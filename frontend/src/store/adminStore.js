import { create } from 'zustand';
import { adminAPI } from '../api/admin.js';

export const useAdminStore = create((set, get) => ({
  admin: null,
  token: localStorage.getItem('ft_admin_token') || null,
  loading: false,
  initialized: false,

  login: async (email, password) => {
    set({ loading: true });
    try {
      const res = await adminAPI.login(email, password);
      localStorage.setItem('ft_admin_token', res.token);
      set({ admin: res.user, token: res.token, loading: false });
      return { ok: true };
    } catch (err) {
      set({ loading: false });
      return { ok: false, error: err.error || 'Login failed' };
    }
  },

  logout: () => {
    localStorage.removeItem('ft_admin_token');
    set({ admin: null, token: null, initialized: true });
  },

  init: async () => {
    const { token } = get();
    if (!token) { set({ initialized: true }); return; }
    try {
      const stats = await adminAPI.getStats();
      set({ initialized: true });
    } catch {
      localStorage.removeItem('ft_admin_token');
      set({ admin: null, token: null, initialized: true });
    }
  }
}));
