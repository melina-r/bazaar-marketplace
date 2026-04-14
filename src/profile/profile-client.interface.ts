export const PROFILE_CLIENT = Symbol('PROFILE_CLIENT');

export interface ProfileClient {
  forwardGetMyProfile(authorization: string): Promise<unknown>;
  forwardPutMyProfile(authorization: string, body: unknown): Promise<unknown>;
}
