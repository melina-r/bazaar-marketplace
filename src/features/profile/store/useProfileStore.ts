import { create } from 'zustand';
import { createProfile as createProfileService, getProfileInformation, getUsername, updateProfileInformation } from '../services/profileService';
import { ProfileData, UpdateProfileParams } from '../types';
import { getApiErrorMessage } from '../../../services/api';

interface ProfileStore {
  id: number | null;
  profile: ProfileData | null;
  isLoading: boolean;
  error: string | null;
  createProfile: (username: string, email: string, token: string) => Promise<void>;
  fetchProfile: () => Promise<void>;
  updateProfile: (params: UpdateProfileParams) => Promise<void>;
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  id: null,
  profile: null,
  isLoading: false,
  error: null,

  createProfile: async (username, email, token) => {
    const data = await createProfileService(username, email, token);
    set({ id: data.id, profile: data });
  },

  getUsername: async (userProfileId: string): Promise<string> => {
    try {
      const username = await getUsername(userProfileId);
      return username;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Could not load username.'));
    }
  },

  fetchProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await getProfileInformation();
      set({ id: data.id, profile: data });
    } catch (err) {
      set({ error: getApiErrorMessage(err, 'Could not load profile.') });
    } finally {
      set({ isLoading: false });
    }
  },

  updateProfile: async (params) => {
    const { id, profile } = get();
    if (!id) throw new Error('No profile id.');
    const username = profile?.username ?? '';
    const email = profile?.email ?? '';
    const updated = await updateProfileInformation({ username, email, ...params }, String(id));
    set({ id: updated.id, profile: updated });
  },
}));
