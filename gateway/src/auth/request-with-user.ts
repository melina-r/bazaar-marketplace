import type { Request } from 'express';
import type { VerifiedUser } from './token-verifier.interface';

export type RequestWithUser = Request & { user?: VerifiedUser };
