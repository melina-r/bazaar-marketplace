import { create } from 'zustand';
import { getCurrentRoute } from '../services/navigationService';

interface PendingRoute {
  name: string;
  params?: object;
}

interface GuestStore {
  isGuest: boolean;
  authRequired: boolean;
  pendingRoute: PendingRoute | null;
  enterAsGuest: () => void;
  exitGuest: () => void;
  requireAuth: () => void;
  clearAuthRequired: () => void;
  clearPendingRoute: () => void;
}

export const useGuestStore = create<GuestStore>((set) => ({
  isGuest: false,
  authRequired: false,
  pendingRoute: null,
  enterAsGuest: () => set({ isGuest: true }),
  exitGuest: () => set({ isGuest: false, authRequired: false }),
  requireAuth: () => {
    const route = getCurrentRoute();
    set({
      authRequired: true,
      pendingRoute: route ? { name: route.name, params: route.params as object | undefined } : null,
    });
  },
  clearAuthRequired: () => set({ authRequired: false, pendingRoute: null }),
  clearPendingRoute: () => set({ pendingRoute: null }),
}));
