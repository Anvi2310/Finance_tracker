import { create } from 'zustand';
import { getMe } from '../api/auth.js';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('ft_token') || null,
  loading: false,
  initialized: false,

  setAuth: (token, user) => {
    localStorage.setItem('ft_token', token);
    set({ token, user });
  },

  logout: () => {
    localStorage.removeItem('ft_token');
    set({ user: null, token: null });
  },

  fetchMe: async () => {
    const { token } = get();
    if (!token) { set({ initialized: true }); return; }
    set({ loading: true });
    try {
      const user = await getMe();
      set({ user, loading: false, initialized: true });
    } catch {
      localStorage.removeItem('ft_token');
      set({ user: null, token: null, loading: false, initialized: true });
    }
  }
}));
