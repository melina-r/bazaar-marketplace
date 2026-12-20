import type { Role } from './roles';

export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');

export type VerifiedUser = {
  uid: string;
  email?: string;
  role?: Role;
};

export interface TokenVerifier {
  verifyIdToken(idToken: string): Promise<VerifiedUser>;
}
