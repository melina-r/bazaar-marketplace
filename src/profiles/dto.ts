export interface CreateUserProfileRequestDto {
  username: string;
  firstName: string;
  lastName: string;
  imageUri: string;
  dni: string;
  location: string;
}

export interface UserProfileResponseDto {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  imageUri: string;
  dni: string;
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface SingleUserProfileResponseDto {
  data: UserProfileResponseDto;
}
