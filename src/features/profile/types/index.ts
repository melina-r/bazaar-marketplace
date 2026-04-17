export type Profile = {
  username: string;
  firstName: string;
  lastName: string;
  dni: string;
  location: string;
  imageUri: string;
};

export type UpdateProfileParams = Partial<Profile>;

export type ProfileData = Profile & {
  id: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateProfileResponse = {
  data: ProfileData;
};
