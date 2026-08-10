import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { generateRoadmap } from '../lib/gemini';
import Roadmap from '../models/Roadmap';
import connectToDatabase from '../lib/mongodb';

const router = Router();

// All goals routes require auth
router.use(requireAuth);

// ── POST /api/goals/generate ──────────────────────────────────────────────────
const generateSchema = z.object({
  monthGoal: z.string().min(3, 'Goal must be at least 3 characters'),
  dailyGoal: z.string().optional(),
  timeframe: z.enum(['1 week', '1 month', '3 months', '6 months']),
});

router.post('/generate', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0].message });
      return;
    }

    const roadmapData = await generateRoadmap(parsed.data);

    await connectToDatabase();

    const newRoadmap = new Roadmap({
      ...roadmapData,
      userId: req.user!.id,
    });
    await newRoadmap.save();

    res.status(201).json(newRoadmap);
  } catch (error) {
    console.error('Goal generation error:', error);
    res.status(500).json({ error: 'Failed to generate roadmap' });
  }
});

export default router;
