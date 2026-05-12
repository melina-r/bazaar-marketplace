jest.mock('../auth/firebase/firebase-admin', () => ({
  getFirebaseAuth: () => ({ getUser: jest.fn(), setCustomUserClaims: jest.fn() }),
}));

import { HttpException, UnauthorizedException } from '@nestjs/common';
import type { RequestWithUser } from '../auth/request-with-user';
import type { ProfilesClient } from './profiles.client';
import { ProfilesController } from './profiles.controller';

describe('ProfilesController.getMyUserProfile', () => {
  let controller: ProfilesController;
  let profiles: jest.Mocked<Pick<ProfilesClient, 'getMyUserProfile'>>;

  const req = { user: { uid: 'firebase-uid', role: 'customer' } } as unknown as RequestWithUser;

  beforeEach(() => {
    profiles = { getMyUserProfile: jest.fn() };
    controller = new ProfilesController(profiles as ProfilesClient);
  });

  it('returns the profile when found and not blocked', async () => {
    const profile = { data: { id: 1, username: 'john', isBlocked: false } };
    profiles.getMyUserProfile.mockResolvedValue(profile as any);
    await expect(controller.getMyUserProfile(req)).resolves.toEqual(profile);
  });

  it('throws UnauthorizedException when profile is blocked', async () => {
    profiles.getMyUserProfile.mockResolvedValue({ data: { id: 1, isBlocked: true } } as any);
    const err = await controller.getMyUserProfile(req).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(UnauthorizedException);
    expect((err as UnauthorizedException).message).toBe('User profile is blocked');
  });

  it('throws UnauthorizedException when profiles service returns 404', async () => {
    profiles.getMyUserProfile.mockRejectedValue(new HttpException('Not Found', 404));
    const err = await controller.getMyUserProfile(req).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(UnauthorizedException);
    expect((err as UnauthorizedException).message).toBe('User profile not found');
  });

  it('rethrows non-404 errors from the profiles service as-is', async () => {
    const original = new HttpException('Service Unavailable', 503);
    profiles.getMyUserProfile.mockRejectedValue(original);
    await expect(controller.getMyUserProfile(req)).rejects.toBe(original);
  });
});
