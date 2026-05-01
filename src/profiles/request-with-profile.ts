import type { RequestWithUser } from '../auth/request-with-user';

export type RequestWithProfile = RequestWithUser & { profileId: number };
