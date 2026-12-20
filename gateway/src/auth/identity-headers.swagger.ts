import { applyDecorators } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { ROLE } from './roles';

export function ApiIdentityHeaders() {
  return applyDecorators(
    ApiHeader({
      name: 'X-User-ID',
      required: true,
      description: 'ID del usuario inyectado por el API Gateway',
    }),
    ApiHeader({
      name: 'X-User-Role',
      required: true,
      description: 'Rol del usuario inyectado por el API Gateway',
      schema: { type: 'string', enum: Object.values(ROLE) },
    }),
  );
}
