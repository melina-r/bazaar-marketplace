import { create } from 'zustand';

/** Ephemeral UI state — resets on every app reload. */
interface AppModeSessionStore {
  modeSwitchHintVisible: boolean;
  showModeSwitchHint: () => void;
  dismissModeSwitchHint: () => void;
}

export const useAppModeSessionStore = create<AppModeSessionStore>((set) => ({
  modeSwitchHintVisible: true,
  showModeSwitchHint: () => set({ modeSwitchHintVisible: true }),
  dismissModeSwitchHint: () => set({ modeSwitchHintVisible: false }),
}));
