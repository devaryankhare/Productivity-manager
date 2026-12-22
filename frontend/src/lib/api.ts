/**
 * Central API client for LifeOS frontend.
 * All requests go through here — JWT is automatically attached if present.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('lifeos_token');
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    throw new Error('Please sign in to continue.');
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export async function registerUser(data: { name: string; email: string; password: string }) {
  return apiFetch<{ token: string; user: { id: string; name: string; email: string } }>(
    '/api/auth/register',
    { method: 'POST', body: JSON.stringify(data) }
  );
}

export async function loginUser(data: { email: string; password: string }) {
  return apiFetch<{ token: string; user: { id: string; name: string; email: string } }>(
    '/api/auth/login',
    { method: 'POST', body: JSON.stringify(data) }
  );
}

export async function getMe() {
  return apiFetch<{ id: string; name: string; email: string }>('/api/auth/me');
}

// ── Goals ─────────────────────────────────────────────────────────────────────
export async function generateGoal(data: {
  weekdays?: number[];
  monthGoal: string;
  dailyGoal?: string;
  timeframe: string;
}) {
  return apiFetch<{ _id: string; id?: string }>('/api/goals/generate', {
    method: 'POST',
    body: JSON.stringify({ ...data, startDate: localDay() }),
  });
}

// ── Roadmaps ──────────────────────────────────────────────────────────────────
export async function getRoadmap(id: string) {
  return apiFetch<Roadmap>(`/api/roadmaps/${id}`);
}

export async function listRoadmaps() {
  return apiFetch<Roadmap[]>('/api/roadmaps');
}

export interface RoadmapSummary {
  _id: string;
  title: string;
  timeframe: string;
  summary: string;
  createdAt: string;
}

export interface Roadmap extends RoadmapSummary {
  dailyCommitment: string;
  weekdays?: number[];
  goal?: string;
  startDate: string;
  milestones: {
    id: string;
    title: string;
    status: 'pending' | 'in_progress' | 'completed';
    tasks: Task[];
  }[];
}

export async function sendChat(
  messages: { role: 'user' | 'model'; text: string }[],
  onText: (text: string) => void,
  signal: AbortSignal
) {
  const res = await fetch(API_URL + '/api/chat', {
    method: 'POST', body: JSON.stringify(messages), signal,
    headers: {
      'Content-Type': 'application/json', Accept: 'text/event-stream',
      Authorization: 'Bearer ' + getToken(), 'X-Local-Date': localDay(),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Could not start chat.');
  }
  if (!res.body) throw new Error('Chat stream unavailable.');
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  let reply = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) throw new Error('Chat disconnected before saving. Please retry.');
      pending += value;
      const frames = pending.split(/\r?\n\r?\n/);
      pending = frames.pop() || '';
      for (const frame of frames) {
        const lines = frame.split(/\r?\n/);
        const name = lines.find(l => l.startsWith('event:'))?.slice(6).trim();
        const payload = lines.find(l => l.startsWith('data:'));
        if (!payload) continue;
        const data = JSON.parse(payload.slice(5));
        if (name === 'error') throw new Error(data.error);
        if (name === 'replace') { reply = data.text; onText(reply); }
        if (name === 'delta') {
          reply += data.text;
          onText(reply);
        }
        if (name === 'done') return { reply, _id: String(data._id), action: data.action as Turn['action'], status: data.status as Turn['status'], additional: data.additional as Turn[] | undefined };
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export interface Task {
  _id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
  dueDate: string;
}

export interface Turn {
  _id: string;
  question: string;
  reply: string;
  action?: { heading: string; label: string; lines: string[] };
  status?: 'pending' | 'applying' | 'applied' | 'cancelled' | 'expired';
}

export function decideTasks(id: string, decision: 'confirm' | 'cancel') {
  return apiFetch<{ status: Turn['status']; plan?: Roadmap }>('/api/chat/' + id + '/decision', {
    method: 'POST', body: JSON.stringify({ decision }),
  });
}

export function localDay(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export const loadChat = () => apiFetch<Turn[]>('/api/chat');

export function saveTurn(id: string) {
  return apiFetch<Roadmap>('/api/goals/chat/' + id, {
    method: 'POST', body: JSON.stringify({ startDate: localDay() }),
  });
}

export function deleteTask(plan: string, task: string) {
  return apiFetch<Roadmap>('/api/roadmaps/' + plan + '/tasks/' + task, { method: 'DELETE' });
}

export function changeTask(plan: string, task: string, data: { completed?: boolean; dueDate?: string }) {
  return apiFetch<Roadmap>('/api/roadmaps/' + plan + '/tasks/' + task, {
    method: 'PATCH', body: JSON.stringify(data),
  });
}
