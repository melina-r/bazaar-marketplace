import { create } from 'zustand';
import { createProfile as createProfileService, getProfileInformation, updateProfileInformation } from '../services/profileService';
import { Profile, UpdateProfileParams } from '../types';

interface ProfileStore {
  id: number | null;
  profile: Profile | null;
  isLoading: boolean;
  error: string | null;
  createProfile: (username: string, token: string) => Promise<void>;
  fetchProfile: () => Promise<void>;
  updateProfile: (params: UpdateProfileParams) => Promise<void>;
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  id: null,
  profile: null,
  isLoading: false,
  error: null,

  createProfile: async (username, token) => {
    const data = await createProfileService(username, token);
    set({ id: data.id, profile: data });
  },

  fetchProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await getProfileInformation();
      set({ id: data.id, profile: data });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Could not load profile.' });
    } finally {
      set({ isLoading: false });
    }
  },

  updateProfile: async (params) => {
    const { id, profile } = get();
    if (!id) throw new Error('No profile id.');
    const username = profile?.username ?? '';
    const data = await updateProfileInformation({ username, ...params }, String(id));
    set({ profile: data });
  },
}));
