import { z } from 'zod';

export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) && iso(date) === value;
});

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function today(date = new Date()) {
  return iso(new Date(date.valueOf() - date.getTimezoneOffset() * 60000));
}

type Plan = {
  timeframe: string;
  milestones: { tasks: { title: string; day?: number; dueDate?: string | null }[] }[];
};

export function schedule(plan: Plan, start: string) {
  const first = new Date(start);
  const count = parseInt(plan.timeframe, 10);
  let days = count;
  if (plan.timeframe.includes('week')) days *= 7;
  if (plan.timeframe.includes('month')) {
    const next = new Date(first);
    next.setUTCMonth(first.getUTCMonth() + count, 1);
    const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0));
    next.setUTCDate(Math.min(first.getUTCDate(), last.getUTCDate()));
    days = (next.valueOf() - first.valueOf()) / 86400000;
  }
  const tasks = plan.milestones.flatMap(m => m.tasks);
  tasks.forEach((task, i) => {
    const offset = task.day ? Math.min(days, task.day) - 1 :
      Math.round(i * (days - 1) / Math.max(1, tasks.length - 1));
    task.dueDate ??= iso(new Date(first.valueOf() + offset * 86400000));
  });
}
