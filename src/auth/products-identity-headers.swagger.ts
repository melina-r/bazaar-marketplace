import { applyDecorators } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { ApiProfileIdentityHeaders } from './profile-identity-headers.swagger';
import { ROLE } from './roles';

export function ApiProductsIdentityHeaders() {
  return applyDecorators(
    ApiProfileIdentityHeaders(),
    ApiHeader({
      name: 'X-User-Role',
      required: true,
      description: 'Rol del usuario inyectado por el API Gateway',
      schema: { type: 'string', enum: Object.values(ROLE) },
    }),
  );
}
