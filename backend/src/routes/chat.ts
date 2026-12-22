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

router.post('/', requireAuth, async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success || parsed.data[parsed.data.length - 1]?.role !== 'user') {
    res.status(400).json({ error: 'Send a message of up to 4000 characters.' });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'Chat needs GEMINI_API_KEY in backend/.env and a server restart. You can still create a local plan under Goals.' });
    return;
  }
  try {
    const reply = await chat(parsed.data);
    const question = parsed.data[parsed.data.length - 1].text;
    res.json(await Turn.create({ userId: req.user!.id, question, reply }));
  } catch {
    res.status(502).json({ error: 'Gemini could not respond. Check the model, API key and quota.' });
  }
});

export default router;
