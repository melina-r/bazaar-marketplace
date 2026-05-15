import { api, ApiError, UsernameAlreadyTakenError } from '../../../services/api';
import { requireAuthToken } from '../../../services/requireAuthToken';
import { CreateProfileResponse, ProfileData, ProfileImageFile, PublicProfile, UpdateProfileParams } from '../types';

export const createProfile = async (username: string, email: string, token: string): Promise<CreateProfileResponse['data']> => {
  try {
    const response = await api.post<CreateProfileResponse>('/api/user-profiles', { username, email }, {
      authToken: token,
    });
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      throw new UsernameAlreadyTakenError();
    }
    throw error;
  }
};

export const getPublicProfile = async (userProfileId: string): Promise<PublicProfile> => {
  const token = await requireAuthToken();
  const response = await api.get<{ data: PublicProfile }>(`/api/user-profiles/${userProfileId}`, {
    authToken: token,
  });
  return response.data;
};

export const getProfileInformation = async (): Promise<ProfileData> => {
  const token = await requireAuthToken();
  const response = await api.get<{ data: ProfileData }>('/api/user-profiles/me', {
    authToken: token,
  });
  return response.data;
};

// Gateway expects multipart/form-data: the image goes as a `file` field whose
// value RN serialises into a multipart file part using { uri, name, type }.
const appendImage = (form: FormData, image: ProfileImageFile) => {
  const name = image.name ?? 'profile.jpg';
  const type = image.type ?? 'image/jpeg';
  form.append('file', { uri: image.uri, name, type } as unknown as Blob);
};

export const updateProfileInformation = async (params: UpdateProfileParams, id: string): Promise<ProfileData> => {
  const token = await requireAuthToken();
  const form = new FormData();
  const { image, ...rest } = params;
  for (const [key, value] of Object.entries(rest)) {
    if (value === undefined) continue;
    form.append(key, String(value));
  }
  if (image) appendImage(form, image);

  const response = await api.put<{ data: ProfileData }>(`/api/user-profiles/${id}`, form, {
    authToken: token,
  });
  return response.data;
};
