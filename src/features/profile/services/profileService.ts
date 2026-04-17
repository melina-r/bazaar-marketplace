import { api } from '../../../services/api';
import { Profile } from '../types';

export const getProfileInformation = async (token: string, uid: string): Promise<Profile> => {
  const response = await api.get<{ data: Profile }>('/user-profiles/me', {
    authToken: token,
    headers: { 'X-End-User-Id': uid },
  });
  return response.data;
};
