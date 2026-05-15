export type Profile = {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  dni: string;
  location: string;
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
};
