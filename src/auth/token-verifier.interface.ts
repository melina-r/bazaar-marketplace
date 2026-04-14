export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');

export type VerifiedUser = {
  uid: string;
  email?: string;
};

export interface TokenVerifier {
  verifyIdToken(idToken: string): Promise<VerifiedUser>;
}
