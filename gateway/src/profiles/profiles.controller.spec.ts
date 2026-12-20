jest.mock('../auth/firebase/firebase-admin', () => ({
  getFirebaseAuth: () => ({ getUser: jest.fn(), setCustomUserClaims: jest.fn() }),
}));

import { HttpException, UnauthorizedException } from '@nestjs/common';
import type { RequestWithUser } from '../auth/request-with-user';
import type { ProfilesClient } from './profiles.client';
import { ProfilesController } from './profiles.controller';

describe('ProfilesController.getMyUserProfile', () => {
  let controller: ProfilesController;
  let profiles: jest.Mocked<Pick<ProfilesClient, 'requireMyUserProfile'>>;

  const req = { user: { uid: 'firebase-uid', role: 'customer' } } as unknown as RequestWithUser;

  beforeEach(() => {
    profiles = { requireMyUserProfile: jest.fn() };
    controller = new ProfilesController(profiles as ProfilesClient);
  });

  it('returns the profile when found and not blocked', async () => {
    const profile = { data: { id: 1, username: 'john', isBlocked: false } };
    profiles.requireMyUserProfile.mockResolvedValue(profile as any);
    await expect(controller.getMyUserProfile(req)).resolves.toEqual(profile);
  });

  it('propagates UnauthorizedException when profile is blocked', async () => {
    const err = new UnauthorizedException('User profile is blocked');
    profiles.requireMyUserProfile.mockRejectedValue(err);
    await expect(controller.getMyUserProfile(req)).rejects.toBe(err);
  });

  it('propagates UnauthorizedException when profiles service returns 404', async () => {
    const err = new UnauthorizedException('User profile not found');
    profiles.requireMyUserProfile.mockRejectedValue(err);
    await expect(controller.getMyUserProfile(req)).rejects.toBe(err);
  });

  it('rethrows non-404 errors from the profiles service as-is', async () => {
    const original = new HttpException('Service Unavailable', 503);
    profiles.requireMyUserProfile.mockRejectedValue(original);
    await expect(controller.getMyUserProfile(req)).rejects.toBe(original);
  });
});
