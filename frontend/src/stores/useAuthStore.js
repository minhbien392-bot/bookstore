import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axiosClient, { TOKEN_STORAGE_KEY } from '../api/axiosClient';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      loading: false,

      login: async (email, password) => {
        set({ loading: true });
        try {
          const { data } = await axiosClient.post('/auth/login', { email, password });
          localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
          set({ token: data.token, user: data.user, loading: false });
          return data.user;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      register: async (fullName, email, password) => {
        set({ loading: true });
        try {
          const { data } = await axiosClient.post('/auth/register', {
            fullName,
            email,
            password,
          });
          set({ loading: false });
          return data;
        } catch (error) {
          set({ loading: false });
          throw error;
        }
      },

      refreshProfile: async () => {
        const token = get().token || localStorage.getItem(TOKEN_STORAGE_KEY);
        if (!token) return null;
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        try {
          const { data } = await axiosClient.get('/auth/me');
          set({ token, user: data });
          return data;
        } catch {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          set({ token: null, user: null });
          return null;
        }
      },

      logout: () => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        set({ token: null, user: null });
      },
    }),
    {
      name: 'hihi_auth',
      partialize: (state) => ({ token: state.token, user: state.user }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          localStorage.setItem(TOKEN_STORAGE_KEY, state.token);
        }
      },
    }
  )
);
