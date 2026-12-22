import { refreshMilestones } from '../agents/tasks';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import Roadmap from '../models/Roadmap';
import { day, schedule, today } from '../lib/schedule';

const router = Router();
router.use(requireAuth);

function withDates(plan: InstanceType<typeof Roadmap>) {
  plan.startDate ??= today(plan.createdAt);
  schedule(plan, plan.startDate);
  return plan;
}

router.get('/', async (req, res) => {
  try {
    const plans = await Roadmap.find({ userId: req.user!.id }).sort({ createdAt: -1 });
    res.json(plans.map(withDates));
  } catch {
    res.status(500).json({ error: 'Failed to fetch roadmaps' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const plan = await Roadmap.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!plan) return void res.status(404).json({ error: 'Roadmap not found' });
    res.json(withDates(plan));
  } catch {
    res.status(400).json({ error: 'Unable to load roadmap' });
  }
});

const change = z.object({ completed: z.boolean().optional(), dueDate: day.optional() })
  .refine(data => data.completed !== undefined || data.dueDate !== undefined);

router.patch('/:id/tasks/:taskId', async (req, res) => {
  const input = change.safeParse(req.body);
  if (!input.success) return void res.status(400).json({ error: 'Invalid task update' });
  try {
    const plan = await Roadmap.findOne({ _id: req.params.id, userId: req.user!.id });
    const task = plan?.milestones.flatMap(m => m.tasks).find(t => String(t._id) === req.params.taskId);
    if (!plan || !task) return void res.status(404).json({ error: 'Task not found' });
    withDates(plan);
    const { completed, dueDate } = input.data;
    if (dueDate) task.dueDate = dueDate;
    if (completed !== undefined && completed !== task.completed) {
      task.completed = completed;
      task.completedAt = completed ? new Date() : null;
    }
    refreshMilestones(plan);
    await plan.save();
    res.json(plan);
  } catch {
    res.status(409).json({ error: 'Unable to update task. Refresh and retry.' });
  }
});

router.delete('/:id/tasks/:taskId', async (req, res) => {
  try {
    const plan = await Roadmap.findOne({ _id: req.params.id, userId: req.user!.id });
    const task = plan?.milestones.flatMap(m => m.tasks).find(t => String(t._id) === req.params.taskId);
    if (!plan || !task) return void res.status(404).json({ error: 'Task not found' });
    withDates(plan);
    task.deleteOne();
    refreshMilestones(plan);
    await plan.save();
    res.json(plan);
  } catch {
    res.status(409).json({ error: 'Could not delete this task. Refresh and retry.' });
  }
});

export default router;
