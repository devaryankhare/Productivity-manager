/**
 * Central API client for LifeOS frontend.
 * All requests go through here — JWT is automatically attached if present.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('lifeos_token');
}

async function apiFetch<T = any>(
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
    body: JSON.stringify(data),
  });
}

// ── Roadmaps ──────────────────────────────────────────────────────────────────
export async function getRoadmap(id: string) {
  return apiFetch<any>(`/api/roadmaps/${id}`);
}

export async function listRoadmaps() {
  return apiFetch<any[]>('/api/roadmaps');
}
