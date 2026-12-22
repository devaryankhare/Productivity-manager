import { Type, type FunctionDeclaration } from '@google/genai';
import { randomUUID } from 'node:crypto';
import { Types } from 'mongoose';
import { z } from 'zod';
import Roadmap from '../models/Roadmap';
import { day, schedule, today } from '../lib/schedule';

const id = z.string().regex(/^[a-f0-9]{24}$/);
const title = z.string().trim().min(1).max(300);
const command = z.object({
  operation: z.enum(['add', 'edit', 'delete']),
  roadmapId: z.union([id, z.literal('inbox')]),
  scope: z.enum(['selected', 'all', 'pending', 'completed']).default('selected'),
  taskIds: z.array(id).max(100).default([]),
  milestoneId: id.optional(),
  additions: z.array(z.object({ title, dueDate: day.optional() })).max(30).default([]),
  title: title.optional(), dueDate: day.optional(), completed: z.boolean().optional(),
});

export const taskTool: FunctionDeclaration = {
  name: 'proposeTasks',
  description: 'Preview one requested change to tasks in one roadmap. User confirmation is required.',
  parameters: {
    type: Type.OBJECT,
    required: ['operation', 'roadmapId'],
    properties: {
      operation: { type: Type.STRING, enum: ['add', 'edit', 'delete'] },
      roadmapId: { type: Type.STRING, description: 'Exact saved roadmap ID. For unrelated new tasks use inbox.' },
      milestoneId: { type: Type.STRING, description: 'Optional existing milestone ID for additions only.' },
      scope: { type: Type.STRING, enum: ['selected', 'all', 'pending', 'completed'],
        description: 'Use selected unless user explicitly requests an entire group within this roadmap.' },
      taskIds: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exact task IDs for selected edits or deletions.' },
      additions: { type: Type.ARRAY, items: { type: Type.OBJECT, required: ['title'], properties: {
        title: { type: Type.STRING }, dueDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
      } } },
      title: { type: Type.STRING, description: 'New title for a single existing task.' },
      dueDate: { type: Type.STRING, description: 'New YYYY-MM-DD for edits.' },
      completed: { type: Type.BOOLEAN, description: 'True to finish, false to reopen.' },
    },
  },
};

type Plan = InstanceType<typeof Roadmap>;
export function refreshMilestones(plan: Plan) {
  let active = false;
  for (const m of plan.milestones) {
    if (!m.tasks.length) m.status = 'pending';
    else if (m.tasks.every(t => t.completed)) m.status = 'completed';
    else {
      m.status = !active || m.tasks.some(t => t.completed) ? 'in_progress' : 'pending';
      active = true;
    }
  }
}

export async function preview(userId: string, date: string, args: unknown) {
  const input = command.safeParse(args);
  if (!input.success) return;
  const cmd = input.data;
  const inbox = cmd.roadmapId === 'inbox';

  const plan = await Roadmap.findOne(inbox ? { userId, inbox: true } : { userId, _id: cmd.roadmapId });
  if (!plan && (!inbox || cmd.operation !== 'add')) return;
  const lines: string[] = [];
  if (plan) schedule(plan, plan.startDate || today(plan.createdAt));
  if (cmd.operation === 'add') {
    if (!cmd.additions.length) return;
    const milestone = cmd.milestoneId ? plan?.milestones.id(cmd.milestoneId) :
      plan?.milestones.find(m => m.status !== 'completed') || plan?.milestones[0];
    if (cmd.milestoneId && !milestone) return;
    cmd.milestoneId = milestone?._id.toString();
    for (const item of cmd.additions) {
      item.dueDate ??= date;
      lines.push(item.title + ' (' + item.dueDate + ')');
    }
  } else {
    if (!plan) return;
    const tasks = plan.milestones.flatMap(m => m.tasks).filter(t =>
      cmd.scope === 'selected' ? cmd.taskIds.includes(String(t._id)) :
        cmd.scope === 'all' || t.completed === (cmd.scope === 'completed'));
    if (!tasks.length || (cmd.scope === 'selected' && tasks.length !== cmd.taskIds.length)) return;
    if (cmd.operation === 'edit' && ((!cmd.title && !cmd.dueDate && cmd.completed === undefined) ||
      (cmd.title && tasks.length !== 1))) return;
    cmd.taskIds = tasks.map(t => String(t._id));
    for (const t of tasks) {
      const before = t.title + ' (' + t.dueDate + ', ' + (t.completed ? 'done' : 'open') + ')';
      const after = [cmd.title, cmd.dueDate, cmd.completed === undefined ? '' : cmd.completed ? 'done' : 'open'];
      lines.push(cmd.operation === 'delete' ? before : before + ' -> ' + after.filter(Boolean).join(', '));
    }
  }
  const name = plan?.title || 'Personal tasks';
  const section = cmd.operation === 'add' ? ' / ' + (cmd.milestoneId ? plan?.milestones.id(cmd.milestoneId)?.title : 'Inbox') : '';
  const label = { add: 'Add', edit: 'Edit', delete: 'Delete' }[cmd.operation];
  return {
    planId: String(plan?._id || new Types.ObjectId()), version: plan ? plan.__v : -1,
    date, cmd, label, lines, heading: label + ' ' + lines.length + ' task(s) in ' + name + section,
  };
}

export type Proposal = NonNullable<Awaited<ReturnType<typeof preview>>>;

export async function apply(userId: string, action: Proposal) {
  const { planId, version, date, cmd } = action;
  const plan = version === -1 ? new Roadmap({
    _id: planId, userId, inbox: true, title: 'Personal tasks', timeframe: '1 month',
    startDate: date, summary: 'Tasks added from chat.',
  }) : await Roadmap.findOne({ _id: planId, userId, __v: version });
  if (!plan) throw new Error('Outdated proposal');
  schedule(plan, plan.startDate || today(plan.createdAt));
  if (cmd.operation === 'add') {
    if (!plan.milestones.length) plan.milestones.push({ id: randomUUID(), title: 'Inbox', tasks: [] });
    const m = cmd.milestoneId ? plan.milestones.id(cmd.milestoneId) : plan.milestones[0];
    if (!m) throw new Error('Missing milestone');
    for (const item of cmd.additions) m.tasks.push({ id: randomUUID(), ...item });
  } else {
    const targets = new Set(cmd.taskIds);
    const found = plan.milestones.flatMap(m => m.tasks).filter(t => targets.has(String(t._id)));
    if (!found.length || found.length !== targets.size) throw new Error('Task selection changed');
    for (const m of plan.milestones) {
      for (const task of [...m.tasks]) {
        if (!targets.has(String(task._id))) continue;
        if (cmd.operation === 'delete') task.deleteOne();
        else {
          if (cmd.title) task.title = cmd.title;
          if (cmd.dueDate) task.dueDate = cmd.dueDate;
          if (cmd.completed !== undefined && task.completed !== cmd.completed) {
            task.completed = cmd.completed;
            task.completedAt = cmd.completed ? new Date() : null;
          }
        }
      }
    }
  }
  refreshMilestones(plan);
  return plan.save();
}

// Resolve explicit bulk requests against the full account, including plans outside the coach snapshot.
export async function bulkDelete(userId: string, date: string, question: string) {
  const text = question.trim().toLowerCase().replace(/[.!?]+$/, '').replace(/\s+/g, ' ');
  const match = /^(?:please )?(?:delete|remove|clear) all (?:(pending|completed) )?(?:(.+?) )?tasks?(?: (?:of|in|from|for) (.+))?$/.exec(text);
  if (!match || (match[2] && match[3])) return;
  const topic = (match[3] || match[2] || '').replace(/^(?:my|the) /, '').replace(/^["']|["']$/g, '');
  const scope = match[1] || 'all';
  const plans = await Roadmap.find({ userId }).select('title goal').lean();
  const proposals: Proposal[] = [];
  for (const p of plans) {
    const names = [p.title, p.goal || ''].map(name => name.trim().toLowerCase());
    if (topic && !names.some(name => name.includes(topic))) continue;
    const action = await preview(userId, date, {
      operation: 'delete', roadmapId: String(p._id), scope,
    });
    if (action) proposals.push(action);
  }
  return proposals;
}
