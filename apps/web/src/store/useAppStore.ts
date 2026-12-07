import { create } from 'zustand';
import type { UserRole } from '@wicket-royale/shared-types';

export interface AuthUser {
  id: string;
  username: string;
  email?: string;
  role: UserRole;
  level: number;
  xp: number;
  isGuest: boolean;
  coins?: number;
  rating?: number;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppState {
  user: AuthUser | null;
  authChecked: boolean;
  theme: 'dark' | 'light';
  toasts: ToastItem[];
  setUser: (user: AuthUser | null) => void;
  setAuthChecked: (checked: boolean) => void;
  toggleTheme: () => void;
  pushToast: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  authChecked: false,
  theme: 'dark',
  toasts: [],
  setUser: (user) => set({ user, authChecked: true }),
  setAuthChecked: (authChecked) => set({ authChecked }),
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      return { theme: next };
    }),
  pushToast: (type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => {
      if (type === 'error' && s.toasts.some((t) => t.type === type && t.message === message)) return s;
      return { toasts: [...s.toasts, { id, type, message }] };
    });
    if (type === 'error') return;
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

