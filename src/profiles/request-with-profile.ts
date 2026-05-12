import type { RequestWithUser } from '../auth/request-with-user';
import type { VerifiedUser } from '../auth/token-verifier.interface';

export type RequestWithProfile = RequestWithUser & { user: VerifiedUser; profileId: number };
