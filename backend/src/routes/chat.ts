import { apply, bulkDelete, preview, type Proposal } from '../agents/tasks';
import { coachingContext } from '../agents/context';
import { day, today } from '../lib/schedule';
import Turn from '../models/Turn';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { chat } from '../lib/gemini';

const router = Router();
const schema = z.array(z.object({
  role: z.enum(['user', 'model']),
  text: z.string().trim().min(1).max(4000),
})).min(1).max(11);

router.get('/', requireAuth, async (req, res) => {
  try {
    const turns = await Turn.find({ userId: req.user!.id }).sort({ createdAt: 1 });
    res.json(turns);
  } catch {
    res.status(500).json({ error: 'Could not load conversation.' });
  }
});

router.post('/:id/decision', requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const decision = req.body?.decision;
  if (!['confirm', 'cancel'].includes(decision) || !/^[a-f0-9]{24}$/.test(req.params.id)) {
    return void res.status(400).json({ error: 'Invalid decision' });
  }
  const filter = { _id: req.params.id, userId };
  try {
    const turn = await Turn.findOneAndUpdate({ ...filter, status: 'pending' },
      { status: decision === 'cancel' ? 'cancelled' : 'applying' }, { returnDocument: 'after' });
    if (!turn) return void res.status(409).json({ error: 'This preview is no longer available.' });
    if (decision === 'cancel') return void res.json({ status: 'cancelled' });
    const plan = await apply(userId, turn.action as Proposal);
    await Turn.updateOne(filter, { status: 'applied' });
    res.json({ status: 'applied', plan });
  } catch {
    await Turn.updateOne({ ...filter, status: 'applying' }, { status: 'expired' }).catch(() => {});
    res.status(409).json({ error: 'Refresh your tasks and request a new preview.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success || parsed.data[parsed.data.length - 1]?.role !== 'user') {
    res.status(400).json({ error: 'Send a message of up to 4000 characters.' });
    return;
  }
  const streaming = req.get('Accept') === 'text/event-stream';
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  function event(name: string, data: unknown) {
    res.write('event: ' + name + '\ndata: ' + JSON.stringify(data) + '\n\n');
  }

  try {
    const date = day.safeParse(req.get('X-Local-Date'));
    const localDate = date.success ? date.data : today();
    const question = parsed.data[parsed.data.length - 1].text;
    const deletions = await bulkDelete(req.user!.id, localDate, question);
    if (!deletions && !process.env.GEMINI_API_KEY) {
      return void res.status(503).json({ error: 'Gemini is unavailable.' });
    }
    if (streaming) {
      res.set({
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders();
    }
    if (deletions) {
      const total = deletions.reduce((sum, d) => sum + d.lines.length, 0);
      const reply = total
        ? 'Found ' + total + ' tasks in ' + deletions.length + ' matching roadmap(s). Confirm each roadmap separately. Empty roadmaps are skipped. Roadmap headings will remain.'
        : 'No tasks found in matching roadmaps. Check the title or use Delete beside a task in Tasks.';
      const turns = await Turn.insertMany((deletions.length ? deletions : [undefined]).map((action, i) => ({
        userId: req.user!.id, question, reply: i ? 'Review this roadmap separately.' : reply,
        action, status: action ? 'pending' : undefined,
      })));
      const [first, ...additional] = turns;
      const result = { ...first.toObject(), additional };
      if (streaming) {
        event('delta', { text: reply });
        event('done', result);
        res.end();
      } else res.json(result);
      return;
    }
    const context = await coachingContext(req.user!.id, localDate);
    let reply = '';
    let action: Proposal | undefined;
    let calls = 0;
    for await (const text of chat(parsed.data, context, controller.signal)) {
      if (controller.signal.aborted) return;
      if (typeof text !== 'string') {
        calls++;
        if (text.name === 'proposeTasks') action = await preview(req.user!.id, date.success ? date.data : today(), text.args);
        continue;
      }
      reply += text;
      if (streaming) event('delta', { text });
    }
    if (controller.signal.aborted) return;
    if (calls) {
      if (calls !== 1) action = undefined;
      reply = action ? 'Review the proposed changes below.' : 'Please specify one roadmap and the exact tasks to change. Nothing was changed.';
      if (streaming) event('replace', { text: reply });
    }
    if (!reply.trim()) throw new Error('Empty response');
    const turn = await Turn.create({ userId: req.user!.id, question, reply, action, status: action ? 'pending' : undefined });
    if (streaming) {
      event('done', { _id: turn.id, action, status: turn.status });
      res.end();
    } else res.json(turn);
  } catch {
    if (controller.signal.aborted) return;
    const failure = { error: 'Chat could not finish. Please retry.' };
    if (res.headersSent) {
      event('error', failure);
      res.end();
    } else res.status(502).json(failure);
  }
});

export default router;
