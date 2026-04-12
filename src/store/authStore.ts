import { create } from 'zustand';

// Dummy auth — replace with Firebase implementation below when ready

interface AuthStore {
  user: { uid: string; email: string } | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  loading: false,

  login: async (email: string, _password: string) => {
    set({ user: { uid: 'dummy-uid', email }, token: 'dummy-token' });
  },

  logout: async () => {
    set({ user: null, token: null });
  },

  initialize: () => {
    // No-op for dummy auth — starts unauthenticated
    return () => {};
  },
}));
