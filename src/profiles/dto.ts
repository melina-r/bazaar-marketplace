import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Alineado con `CreateUserProfileRequestSchema` del upstream (campos opcionales, default ""). */
export class CreateUserProfileRequestDto {
  @ApiProperty({ default: '' })
  username!: string;

  @ApiProperty()
  email!: string;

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

export class UpdateUserProfileRequestDto {
  @ApiProperty({ default: '' })
  username!: string;

  @ApiProperty()
  email!: string;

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

export class UpdateUserProfileMultipartRequestDto extends UpdateUserProfileRequestDto {
  @ApiPropertyOptional({ type: 'string', format: 'binary' })
  file?: unknown;
}

export class UserProfileResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  username!: string;

  @ApiProperty()
  email!: string;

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

  @ApiPropertyOptional({ default: false })
  isBlocked?: boolean;
}

export class SingleUserProfileResponseDto {
  @ApiProperty({ type: UserProfileResponseDto })
  data!: UserProfileResponseDto;
}

/** Alineado con `MultipleUserProfilesResponseSchema` del upstream (admin list paginada). */
export class MultipleUserProfilesResponseDto {
  @ApiProperty({
    type: [UserProfileResponseDto],
    description:
      'Perfiles de la página solicitada, ordenados por createdAt descendente (más recientes primero).',
  })
  data!: UserProfileResponseDto[];

  @ApiProperty({
    description:
      'Índice de página actual (base 1), eco del query param `page`.',
  })
  page!: number;

  @ApiProperty({
    description: 'Tamaño de página, eco del query param `pageSize`.',
  })
  pageSize!: number;

  @ApiProperty({
    description:
      'Total de perfiles en todas las páginas. Páginas totales ≈ ceil(count / pageSize) (o 0 si count es 0).',
  })
  count!: number;
}

export { ErrorResponseDto } from '../common/dto/error-response.dto';
