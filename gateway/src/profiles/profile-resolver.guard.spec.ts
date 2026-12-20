import { ExecutionContext } from '@nestjs/common';
import { ROLE } from '../auth/roles';
import type { RequestWithUser } from '../auth/request-with-user';
import type { ProfileIdentityCache } from './profile-identity.cache';
import type { ProfilesClient } from './profiles.client';
import type { RequestWithProfile } from './request-with-profile';
import { ProfileResolverGuard, SUPERADMIN_SYNTHETIC_PROFILE_ID } from './profile-resolver.guard';

function createHttpContext(req: Partial<RequestWithUser>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req as RequestWithUser,
    }),
    getClass: jest.fn(),
    getHandler: jest.fn(),
    getArgs: jest.fn(),
    getArgByIndex: jest.fn(),
    getType: () => 'http',
    switchToRpc: jest.fn(),
    switchToWs: jest.fn(),
  } as unknown as ExecutionContext;
}

describe('ProfileResolverGuard', () => {
  let guard: ProfileResolverGuard;
  let profileCache: jest.Mocked<Pick<ProfileIdentityCache, 'getProfileId' | 'setProfileId'>>;
  let profiles: jest.Mocked<Pick<ProfilesClient, 'requireMyUserProfile'>>;

  beforeEach(() => {
    profileCache = { getProfileId: jest.fn(), setProfileId: jest.fn() };
    profiles = { requireMyUserProfile: jest.fn() };
    guard = new ProfileResolverGuard(
      profileCache as ProfileIdentityCache,
      profiles as ProfilesClient,
    );
  });

  it('returns false when req.user is not set', async () => {
    await expect(guard.canActivate(createHttpContext({}))).resolves.toBe(false);
  });

  it('sets profileId from cache and returns true on cache hit', async () => {
    profileCache.getProfileId.mockResolvedValue(42);
    const req: Partial<RequestWithUser> = { user: { uid: 'firebase-uid' } };
    await expect(guard.canActivate(createHttpContext(req))).resolves.toBe(true);
    expect((req as RequestWithProfile).profileId).toBe(42);
    expect(profiles.requireMyUserProfile).not.toHaveBeenCalled();
  });

  it('fetches from profiles service, caches the result and sets profileId on cache miss', async () => {
    profileCache.getProfileId.mockResolvedValue(undefined);
    profiles.requireMyUserProfile.mockResolvedValue({ data: { id: 7 } } as any);
    const req: Partial<RequestWithUser> = { user: { uid: 'firebase-uid' } };
    await expect(guard.canActivate(createHttpContext(req))).resolves.toBe(true);
    expect(profiles.requireMyUserProfile).toHaveBeenCalledWith('firebase-uid', undefined);
    expect(profileCache.setProfileId).toHaveBeenCalledWith('firebase-uid', 7);
    expect((req as RequestWithProfile).profileId).toBe(7);
  });

  it('propagates error when profiles service throws on cache miss', async () => {
    profileCache.getProfileId.mockResolvedValue(undefined);
    profiles.requireMyUserProfile.mockRejectedValue(new Error('not found'));
    await expect(
      guard.canActivate(createHttpContext({ user: { uid: 'firebase-uid' } })),
    ).rejects.toThrow('not found');
  });

  it('sets synthetic profileId and returns true for superadmin without calling profiles service', async () => {
    const req: Partial<RequestWithUser> = { user: { uid: 'super-uid', role: ROLE.SUPERADMIN } };
    await expect(guard.canActivate(createHttpContext(req))).resolves.toBe(true);
    expect((req as RequestWithProfile).profileId).toBe(SUPERADMIN_SYNTHETIC_PROFILE_ID);
    expect(profileCache.getProfileId).not.toHaveBeenCalled();
    expect(profiles.requireMyUserProfile).not.toHaveBeenCalled();
  });
});
