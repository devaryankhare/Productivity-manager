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
  goal?: string;
  startDate: string;
  milestones: {
    id: string;
    title: string;
    status: 'pending' | 'in_progress' | 'completed';
    tasks: Task[];
  }[];
}

export function sendChat(messages: { role: 'user' | 'model'; text: string }[]) {
  return apiFetch<Turn>('/api/chat', {
    method: 'POST',
    body: JSON.stringify(messages),
  });
}

export interface Task {
  _id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
  dueDate: string;
}

export interface Turn { _id: string; question: string; reply: string }

export function localDay(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export const loadChat = () => apiFetch<Turn[]>('/api/chat');

export function saveTurn(id: string) {
  return apiFetch<Roadmap>('/api/goals/chat/' + id, {
    method: 'POST', body: JSON.stringify({ startDate: localDay() }),
  });
}

export function changeTask(plan: string, task: string, data: { completed?: boolean; dueDate?: string }) {
  return apiFetch<Roadmap>('/api/roadmaps/' + plan + '/tasks/' + task, {
    method: 'PATCH', body: JSON.stringify(data),
  });
}
