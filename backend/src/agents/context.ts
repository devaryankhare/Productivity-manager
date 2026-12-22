import Roadmap from '../models/Roadmap';
import { schedule, today } from '../lib/schedule';

export interface PlanningContext {
  start: string;
  workload: Record<string, number>;
}

async function snapshot(userId: string) {
  const plans = await Roadmap.find({ userId }).sort({ updatedAt: -1 }).lean();
  for (const plan of plans) schedule(plan, plan.startDate || today(plan.createdAt));
  return plans;
}

export async function planningContext(userId: string, start: string): Promise<PlanningContext> {
  const workload: Record<string, number> = {};
  for (const plan of await snapshot(userId)) {
    for (const task of plan.milestones.flatMap(m => m.tasks)) {
      if (!task.completed && task.dueDate && task.dueDate >= start) {
        workload[task.dueDate] = (workload[task.dueDate] || 0) + 1;
      }
    }
  }
  return { start, workload };
}

export async function coachingContext(userId: string, date: string) {
  const plans = await snapshot(userId);
  const roadmaps = plans.slice(0, 15).map(plan => {
    const tasks = plan.milestones.flatMap(m => m.tasks);
    const done = tasks.filter(t => t.completed);
    const pending = tasks.filter(t => !t.completed)
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    return {
      roadmapId: plan._id, milestones: plan.milestones.map(m => ({ id: m._id, title: m.title })),
      title: plan.title.slice(0, 200), commitment: plan.dailyCommitment, timeframe: plan.timeframe,
      total: tasks.length, completed: done.length,
      overdue: pending.filter(t => t.dueDate && t.dueDate < date).length,
      tasks: [...pending.slice(0, 20), ...done.slice(-10)].map(t => ({
        taskId: t._id, title: t.title.slice(0, 200), due: t.dueDate, completed: t.completed, completedAt: t.completedAt,
      })),
    };
  });
  return JSON.stringify({ today: date, totalRoadmaps: plans.length, roadmaps });
}
