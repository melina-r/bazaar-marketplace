import { applyDecorators } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';

export function ApiProfileIdentityHeaders() {
  return applyDecorators(
    ApiHeader({
      name: 'X-User-ID',
      required: true,
      description: 'ID del usuario inyectado por el API Gateway',
    }),
    ApiHeader({
      name: 'X-User-Profile-ID',
      required: true,
      description: 'ID del perfil del usuario inyectado por el API Gateway',
      schema: { type: 'string' },
    }),
  );
}
