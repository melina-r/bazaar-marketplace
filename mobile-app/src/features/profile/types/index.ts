export type Profile = {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  dni: string;
  location: string;
  description: string;
  imageUri: string;
};

export type ProfileImageFile = {
  uri: string;
  name?: string;
  type?: string;
};

export type UpdateProfileParams = Omit<Partial<Profile>, 'imageUri'> & {
  image?: ProfileImageFile;
};

export type ProfileData = Profile & {
  id: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateProfileResponse = {
  data: ProfileData;
};

export type PublicProfile = {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  imageUri: string;
  since: string;
  // Optional: the gateway does not yet expose a profile description. Kept optional
  // so the public profile renders it automatically once the backend adds the field.
  description?: string;
};
