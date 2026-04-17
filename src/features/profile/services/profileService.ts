import { api } from '../../../services/api';
import { useAuthStore } from '../../../store/useAuthStore';
import { Profile, UpdateProfileParams } from '../types';

const getAuthHeaders = async () => {
  const user = useAuthStore.getState().user;
  if (!user) throw new Error('No active session.');
  const token = await user.getIdToken();
  return { token, uid: user.uid };
};

export const getProfileInformation = async (): Promise<Profile> => {
  const { token, uid } = await getAuthHeaders();
  const response = await api.get<{ data: Profile }>('/user-profiles/me', {
    authToken: token,
    headers: { 'X-End-User-Id': uid },
  });
  return response.data;
};

export const updateProfileInformation = async (params: UpdateProfileParams): Promise<Profile> => {
  const { token, uid } = await getAuthHeaders();
  const response = await api.put<{ data: Profile }>('/user-profiles/me', params, {
    authToken: token,
    headers: { 'X-End-User-Id': uid },
  });
  return response.data;
};
