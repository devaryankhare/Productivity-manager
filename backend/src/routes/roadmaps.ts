import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import Roadmap from '../models/Roadmap';
import connectToDatabase from '../lib/mongodb';

const router = Router();

// All roadmap routes require auth
router.use(requireAuth);

// ── GET /api/roadmaps — list all roadmaps for the logged-in user ──────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    await connectToDatabase();
    const roadmaps = await Roadmap.find({ userId: req.user!.id })
      .select('title timeframe summary createdAt')
      .sort({ createdAt: -1 });
    res.json(roadmaps);
  } catch (error) {
    console.error('List roadmaps error:', error);
    res.status(500).json({ error: 'Failed to fetch roadmaps' });
  }
});

// ── GET /api/roadmaps/:id — get a single roadmap ─────────────────────────────
router.get('/:id', async (req: Request, res: Response) => {
  try {
    await connectToDatabase();
    const roadmap = await Roadmap.findOne({
      _id: req.params.id,
      userId: req.user!.id, // ensures users can only access their own roadmaps
    });

    if (!roadmap) {
      res.status(404).json({ error: 'Roadmap not found' });
      return;
    }

    res.json(roadmap);
  } catch (error) {
    console.error('Get roadmap error:', error);
    res.status(500).json({ error: 'Failed to fetch roadmap' });
  }
});

export default router;
