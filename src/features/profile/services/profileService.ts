import { api } from '../../../services/api';
import { useAuthStore } from '../../../store/useAuthStore';
import { CreateProfileResponse, Profile, ProfileData, UpdateProfileParams } from '../types';

const getAuthHeaders = async () => {
  const user = useAuthStore.getState().user;
  if (!user) throw new Error('No active session.');
  const token = await user.getIdToken();
  return { token, uid: user.uid };
};

export const createProfile = async (username: string, token: string): Promise<CreateProfileResponse['data']> => {
  const response = await api.post<CreateProfileResponse>('/api/user-profiles', { username }, {
    authToken: token,
  });
  return response.data;
};

export const getProfileInformation = async (): Promise<ProfileData> => {
  const { token } = await getAuthHeaders();
  const response = await api.get<{ data: ProfileData }>('/api/user-profiles/me', {
    authToken: token,
  });
  return response.data;
};

export const updateProfileInformation = async (params: UpdateProfileParams, id: string): Promise<Profile> => {
  const { token } = await getAuthHeaders();
  const response = await api.put<{ data: Profile }>(`/api/user-profiles/${id}`, params, {
    authToken: token,
  });
  return response.data;
};
