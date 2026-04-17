export type Profile = {
  username: string;
  firstName: string;
  lastName: string;
  dni: string;
  location: string;
  imageUri: string;
};

export type UpdateProfileParams = Partial<Profile>;
