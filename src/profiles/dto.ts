import { ApiExtraModels, ApiProperty, ApiPropertyOptional, getSchemaPath } from '@nestjs/swagger';

/** Alineado con `CreateUserProfileRequestSchema` (campos opcionales, default ""). */
export class CreateUserProfileRequestDto {
  @ApiPropertyOptional({ default: '' })
  username?: string;

  @ApiPropertyOptional({ default: '' })
  email?: string;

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

  @ApiPropertyOptional({ default: '' })
  description?: string;
}

export class UpdateUserProfileRequestDto {
  @ApiPropertyOptional({ default: '' })
  username?: string;

  @ApiPropertyOptional({ default: '' })
  email?: string;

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

  @ApiPropertyOptional({ default: '' })
  description?: string;
}

export class UpdateUserProfileMultipartRequestDto extends UpdateUserProfileRequestDto {
  @ApiPropertyOptional({ type: 'string', format: 'binary' })
  file?: unknown;
}

/** Vista pública de perfil (`PublicUserProfileResponseSchema`). */
export class PublicUserProfileResponseDto {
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
  description!: string;

  @ApiProperty({ format: 'date-time' })
  since!: string;
}

/** Perfil completo (`FullDataUserProfileResponseSchema`). */
export class FullDataUserProfileResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  userId!: string;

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

  @ApiProperty()
  description!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;

  @ApiPropertyOptional({ default: false })
  isBlocked?: boolean;
}

@ApiExtraModels(PublicUserProfileResponseDto, FullDataUserProfileResponseDto)
export class SingleUserProfileResponseDto {
  @ApiProperty({
    oneOf: [
      { $ref: getSchemaPath(PublicUserProfileResponseDto) },
      { $ref: getSchemaPath(FullDataUserProfileResponseDto) },
    ],
  })
  data!: PublicUserProfileResponseDto | FullDataUserProfileResponseDto;
}

@ApiExtraModels(PublicUserProfileResponseDto, FullDataUserProfileResponseDto)
export class MultipleUserProfilesResponseDto {
  @ApiProperty({
    type: 'array',
    items: {
      oneOf: [
        { $ref: getSchemaPath(PublicUserProfileResponseDto) },
        { $ref: getSchemaPath(FullDataUserProfileResponseDto) },
      ],
    },
    description:
      'Elementos de la página actual; cada ítem puede ser vista pública o datos completos según el upstream.',
  })
  data!: Array<PublicUserProfileResponseDto | FullDataUserProfileResponseDto>;

  @ApiProperty({ description: 'Índice de página (base 1).' })
  page!: number;

  @ApiProperty({ description: 'Tamaño de página.' })
  pageSize!: number;

  @ApiProperty({ description: 'Total de filas que cumplen el filtro (todas las páginas).' })
  count!: number;
}

export enum MetricsInterval {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

/** Alineado con `UserMetricsResponseSchema`. */
export class UserMetricsResponseDto {
  @ApiProperty()
  total_users_overall!: number;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    description: 'Conteos por clave de intervalo (p. ej. fecha o bucket).',
  })
  total_users_by_interval!: Record<string, number>;
}

export { ErrorResponseDto } from '../common/dto/error-response.dto';
