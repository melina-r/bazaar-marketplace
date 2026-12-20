import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type AppMode = 'buyer' | 'seller';

const PERSIST_VERSION = 4;

interface PersistedAppModeState {
  mode: AppMode;
  /** @deprecated kept for migration only */
  hasSeenModeOnboarding?: boolean;
  spotlightTourCompleted: boolean;
  spotlightTourSkipped: boolean;
  tourReplayNonce: number;
}

type ModeSwitchOptions = {
  /** After switching, land on Home / Overview instead of staying on Profile. */
  fromProfileTab?: boolean;
};

interface AppModeStore extends PersistedAppModeState {
  /** Session-only: consumed by the tab navigator that mounts after a profile-triggered switch. */
  pendingPrimaryTabFocus: boolean;
  setMode: (mode: AppMode, options?: ModeSwitchOptions) => void;
  toggleMode: (options?: ModeSwitchOptions) => void;
  consumePendingPrimaryTabFocus: () => boolean;
  markSpotlightTourCompleted: () => void;
  markSpotlightTourSkipped: () => void;
  requestTourReplay: () => void;
}

export const useAppModeStore = create<AppModeStore>()(
  persist(
    (set, get) => ({
      mode: 'buyer',
      spotlightTourCompleted: false,
      spotlightTourSkipped: false,
      tourReplayNonce: 0,
      pendingPrimaryTabFocus: false,
      setMode: (mode, options) =>
        set({
          mode,
          pendingPrimaryTabFocus: options?.fromProfileTab ?? false,
        }),
      toggleMode: (options) =>
        set({
          mode: get().mode === 'buyer' ? 'seller' : 'buyer',
          pendingPrimaryTabFocus: options?.fromProfileTab ?? false,
        }),
      consumePendingPrimaryTabFocus: () => {
        const pending = get().pendingPrimaryTabFocus;
        if (pending) set({ pendingPrimaryTabFocus: false });
        return pending;
      },
      markSpotlightTourCompleted: () =>
        set({
          spotlightTourCompleted: true,
          spotlightTourSkipped: false,
          hasSeenModeOnboarding: true,
        }),
      markSpotlightTourSkipped: () =>
        set({
          spotlightTourCompleted: true,
          spotlightTourSkipped: true,
          hasSeenModeOnboarding: true,
        }),
      requestTourReplay: () =>
        set({
          mode: 'buyer',
          spotlightTourCompleted: false,
          spotlightTourSkipped: false,
          tourReplayNonce: get().tourReplayNonce + 1,
        }),
    }),
    {
      name: 'bazaar-app-mode',
      version: PERSIST_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state): PersistedAppModeState => ({
        mode: state.mode,
        spotlightTourCompleted: state.spotlightTourCompleted,
        spotlightTourSkipped: state.spotlightTourSkipped,
        tourReplayNonce: state.tourReplayNonce,
        hasSeenModeOnboarding: state.hasSeenModeOnboarding,
      }),
      migrate: (persisted, version) => {
        const state = persisted as Partial<PersistedAppModeState>;
        if (version < PERSIST_VERSION) {
          return {
            mode: state.mode ?? 'buyer',
            spotlightTourCompleted: state.spotlightTourCompleted ?? false,
            spotlightTourSkipped: state.spotlightTourSkipped ?? false,
            tourReplayNonce: state.tourReplayNonce ?? 0,
            hasSeenModeOnboarding: state.hasSeenModeOnboarding,
          };
        }
        return state as PersistedAppModeState;
      },
    },
  ),
);

/** True once AsyncStorage has rehydrated the mode store. */
export const waitForAppModeHydration = () =>
  new Promise<void>((resolve) => {
    if (useAppModeStore.persist.hasHydrated()) {
      resolve();
      return;
    }
    const unsub = useAppModeStore.persist.onFinishHydration(() => {
      unsub();
      resolve();
    });
  });
