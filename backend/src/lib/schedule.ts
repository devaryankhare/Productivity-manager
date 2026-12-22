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

export function duration(timeframe: string, start: string) {
  const first = new Date(start);
  const count = parseInt(timeframe, 10);
  let days = count;
  if (timeframe.includes('week')) days *= 7;
  if (timeframe.includes('month')) {
    const next = new Date(first);
    next.setUTCMonth(first.getUTCMonth() + count, 1);
    const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0));
    next.setUTCDate(Math.min(first.getUTCDate(), last.getUTCDate()));
    days = (next.valueOf() - first.valueOf()) / 86400000;
  }
  return days;
}

export function schedule(plan: Plan, start: string, weekdays?: number[]) {
  const days = duration(plan.timeframe, start);
  const first = new Date(start);
  const dates = Array.from({ length: days }, (_, i) => new Date(first.valueOf() + i * 86400000))
    .filter(date => !weekdays || weekdays.includes(date.getUTCDay()));
  if (!dates.length) throw new Error('No available dates');
  const tasks = plan.milestones.flatMap(m => m.tasks);
  tasks.forEach((task, i) => {
    const offset = task.day ? Math.min(days, task.day) - 1 :
      Math.round(i * (days - 1) / Math.max(1, tasks.length - 1));
    if (!task.dueDate) {
      const target = first.valueOf() + offset * 86400000;
      task.dueDate = iso(dates.find(d => d.valueOf() >= target) || dates[dates.length - 1]);
    }
  });
}
