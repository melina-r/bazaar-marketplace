import type { Request } from 'express';
import type { Role } from './roles';
import type { VerifiedUser } from './token-verifier.interface';

/**
 * Request post-FirebaseAuthGuard + RolesGuard, donde uid y role son obligatorios.
 * Usar en controllers que aplican `@Roles(...)`; el RolesGuard ya garantiza la presencia de role.
 */
export type AuthenticatedRequest = Request & {
  user: VerifiedUser & { role: Role };
};
