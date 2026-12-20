import { applyDecorators } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { ROLE } from './roles';

export function ApiOrdersIdentityHeaders() {
  return applyDecorators(
    ApiHeader({
      name: 'X-User-ID',
      required: true,
      description: 'ID del usuario (Firebase UID) inyectado por el API Gateway',
      schema: { type: 'string' },
    }),
    ApiHeader({
      name: 'X-User-Profile-ID',
      required: true,
      description: 'ID del perfil del usuario inyectado por el API Gateway',
      schema: { type: 'string' },
    }),
    ApiHeader({
      name: 'X-User-Role',
      required: true,
      description: 'Rol del usuario inyectado por el API Gateway',
      schema: { type: 'string', enum: Object.values(ROLE) },
    }),
  );
}
