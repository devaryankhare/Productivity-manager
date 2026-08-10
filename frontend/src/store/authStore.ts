import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { loginUser, registerUser, getMe } from '@/lib/api';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const { token, user } = await loginUser({ email, password });
          localStorage.setItem('lifeos_token', token);
          set({ token, user, isLoading: false });
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true });
        try {
          const { token, user } = await registerUser({ name, email, password });
          localStorage.setItem('lifeos_token', token);
          set({ token, user, isLoading: false });
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      logout: () => {
        localStorage.removeItem('lifeos_token');
        set({ user: null, token: null });
      },

      hydrate: async () => {
        const token = localStorage.getItem('lifeos_token');
        if (!token || get().user) return;
        try {
          const user = await getMe();
          set({ user, token });
        } catch {
          // Token expired or invalid — clear it
          localStorage.removeItem('lifeos_token');
          set({ user: null, token: null });
        }
      },
    }),
    {
      name: 'lifeos-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
