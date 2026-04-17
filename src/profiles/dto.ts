import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserProfileRequestDto {
  @ApiProperty({ minLength: 1 })
  username!: string;

  @ApiProperty({ minLength: 1 })
  firstName!: string;

  @ApiProperty({ minLength: 1 })
  lastName!: string;

  @ApiProperty({ minLength: 1 })
  imageUri!: string;

  @ApiProperty({ minLength: 1 })
  dni!: string;

  @ApiProperty({ minLength: 1 })
  location!: string;
}

export class UpdateUserProfileRequestDto {
  @ApiPropertyOptional({ default: '' })
  username?: string;

  @ApiPropertyOptional({ default: '' })
  firstName?: string;

  @ApiPropertyOptional({ default: '' })
  lastName?: string;

  @ApiPropertyOptional({ default: '' })
  imageUri?: string;

  @ApiPropertyOptional({ default: '' })
  dni?: string;

  @ApiPropertyOptional({ default: '' })
  location?: string;
}

export class UserProfileResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  username!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty()
  imageUri!: string;

  @ApiProperty()
  dni!: string;

  @ApiProperty()
  location!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class SingleUserProfileResponseDto {
  @ApiProperty({ type: UserProfileResponseDto })
  data!: UserProfileResponseDto;
}

export class ErrorResponseDto {
  @ApiProperty({ default: 'about:blank', enum: ['about:blank'] })
  type!: 'about:blank';

  @ApiProperty()
  title!: string;

  @ApiProperty()
  status!: number;

  @ApiProperty()
  detail!: string;

  @ApiProperty()
  instance!: string;
}
