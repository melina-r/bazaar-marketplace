export const PROFILE_CLIENT = Symbol('PROFILE_CLIENT');

export interface ProfileClient {
  forwardGetMyProfile(): Promise<unknown>;
  forwardPutMyProfile(body: unknown): Promise<unknown>;
}
