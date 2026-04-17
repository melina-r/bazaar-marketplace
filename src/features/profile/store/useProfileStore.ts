import { create } from 'zustand';
import { getProfileInformation, updateProfileInformation } from '../services/profileService';
import { Profile, UpdateProfileParams } from '../types';

interface ProfileStore {
  profile: Profile | null;
  isLoading: boolean;
  error: string | null;
  fetchProfile: () => Promise<void>;
  updateProfile: (params: UpdateProfileParams) => Promise<void>;
}

export const useProfileStore = create<ProfileStore>((set) => ({
  profile: null,
  isLoading: false,
  error: null,

  fetchProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await getProfileInformation();
      set({ profile: data });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Could not load profile.' });
    } finally {
      set({ isLoading: false });
    }
  },

  updateProfile: async (params) => {
    const data = await updateProfileInformation(params);
    set({ profile: data });
  },
}));
