import { create } from 'zustand';
import { User } from 'firebase/auth';
import * as authService from '../features/auth/services/authService';
import * as pinAuthService from '../features/auth/services/pinAuthService';
import { useWishlistStore } from '../features/wishlist/store/useWishlistStore';

interface AuthStore {
  user: User | null;
  initializing: boolean;
  isRegistering: boolean;
  setUser: (user: User | null) => void;
  setInitializing: (value: boolean) => void;
  login: (email: string, password: string, keepSignedIn: boolean) => Promise<void>;
  register: (email: string, password: string, username: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  changeEmail: (newEmail: string, currentPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  loginWithPin: (pin: string) => Promise<void>;
  verifyPasswordForPinFlow: (password: string) => Promise<void>;
  savePin: (pin: string, email: string, password: string) => Promise<void>;
  removePin: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  initializing: true,
  isRegistering: false,

  setUser: (user) => set({ user }),
  setInitializing: (value) => set({ initializing: value }),

  login: async (email, password, keepSignedIn) => {
    await authService.login(email, password, keepSignedIn);
  },

  register: async (email, password, username) => {
    set({ isRegistering: true });
    try {
      await authService.register(email, password, username);
    } finally {
      set({ isRegistering: false });
    }
  },

  resetPassword: async (email) => {
    await authService.resetPassword(email);
  },

  logout: async () => {
    await authService.logout();
    useWishlistStore.getState().clearWishlist();
  },

  changeEmail: async (newEmail, currentPassword) => {
    const user = get().user;
    if (!user) throw new Error('No active session.');
    await authService.changeEmail(user, newEmail, currentPassword);
  },

  changePassword: async (currentPassword, newPassword) => {
    const user = get().user;
    if (!user) throw new Error('No active session.');
    await authService.changePassword(user, currentPassword, newPassword);
  },

  loginWithPin: async (pin) => {
    await pinAuthService.loginWithPin(pin);
  },

  verifyPasswordForPinFlow: async (password) => {
    const user = get().user;
    if (!user) throw new Error('No active session.');
    await pinAuthService.verifyPasswordForPinFlow(user, password);
  },

  savePin: async (pin, email, password) => {
    const user = get().user;
    if (!user) throw new Error('No active session.');
    await pinAuthService.savePin(pin, email, password);
  },

  removePin: async () => {
    const user = get().user;
    if (!user) throw new Error('No active session.');
    await pinAuthService.removePin(user);
  },
}));
