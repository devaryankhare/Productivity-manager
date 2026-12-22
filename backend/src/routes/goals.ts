import Turn from '../models/Turn';
import { day, schedule, today } from '../lib/schedule';
import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { generateRoadmap } from '../lib/gemini';
import Roadmap from '../models/Roadmap';
import { planningContext } from '../agents/context';

const router = Router();

// All goals routes require auth
router.use(requireAuth);

// ── POST /api/goals/generate ──────────────────────────────────────────────────
const generateSchema = z.object({
  startDate: day.optional(),
  weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
  monthGoal: z.string().trim().max(1500).min(3, 'Goal must be at least 3 characters'),
  dailyGoal: z.string().max(300).optional(),
  timeframe: z.enum(['1 week', '1 month', '3 months', '6 months']),
});

router.post('/generate', async (req: Request, res: Response) => {
  try {
    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0].message });
      return;
    }

    const startDate = parsed.data.startDate || today();
    const context = await planningContext(req.user!.id, startDate);
    const roadmapData = await generateRoadmap(parsed.data, context);
    schedule(roadmapData, startDate, parsed.data.weekdays);
    const newRoadmap = new Roadmap({
      ...roadmapData, startDate, goal: parsed.data.monthGoal,
      userId: req.user!.id,
    });
    await newRoadmap.save();

    res.status(201).json(newRoadmap);
  } catch (error) {
    console.error('Goal generation failed', error instanceof Error ? error.name : 'Unknown');
    res.status(500).json({ error: 'Failed to generate roadmap' });
  }
});

router.post('/chat/:id', async (req, res) => {
  const userId = req.user!.id;
  const start = day.safeParse(req.body.startDate);
  if (!start.success) return void res.status(400).json({ error: 'Invalid start date' });
  const filter = { _id: req.params.id, userId };
  try {
    const turn = await Turn.findOne(filter);
    if (!turn) return void res.status(404).json({ error: 'Message not found' });
    // Reusing the turn ID makes retries safe even across browser tabs.
    const existing = await Roadmap.findOne(filter);
    if (existing) return void res.json(existing);
    if (!process.env.GEMINI_API_KEY) return void res.status(503).json({ error: 'Gemini is unavailable.' });
    const plan = await generateRoadmap({
      monthGoal: turn.question, reply: turn.reply, timeframe: '1 month',
    }, await planningContext(userId, start.data));
    schedule(plan, start.data);
    const saved = await Roadmap.findOneAndUpdate(filter, {
      $setOnInsert: { ...plan, goal: plan.title, startDate: start.data },
    }, { upsert: true, returnDocument: 'after', runValidators: true });
    res.status(201).json(saved);
  } catch {
    res.status(502).json({ error: 'Could not create the goal. Please try again.' });
  }
});

export default router;
