import type { Cache } from 'cache-manager';
import { ProfileIdentityCache } from './profile-identity.cache';

describe('ProfileIdentityCache', () => {
  let cache: jest.Mocked<Pick<Cache, 'get' | 'set' | 'del'>>;
  let identityCache: ProfileIdentityCache;

  beforeEach(() => {
    cache = { get: jest.fn(), set: jest.fn(), del: jest.fn() };
    identityCache = new ProfileIdentityCache(cache as Cache);
  });

  it('getProfileId returns undefined on cache miss', async () => {
    cache.get.mockResolvedValue(undefined);
    await expect(identityCache.getProfileId('uid-1')).resolves.toBeUndefined();
    expect(cache.get).toHaveBeenCalledWith('uid-1');
  });

  it('getProfileId returns the cached value on cache hit', async () => {
    cache.get.mockResolvedValue(42);
    await expect(identityCache.getProfileId('uid-1')).resolves.toBe(42);
  });

  it('setProfileId writes the forward and reverse entries', async () => {
    await identityCache.setProfileId('uid-1', 42);
    expect(cache.set).toHaveBeenCalledWith('uid-1', 42);
    expect(cache.set).toHaveBeenCalledWith('profile:42', 'uid-1');
  });

  it('evictByProfileId does nothing when there is no reverse entry', async () => {
    cache.get.mockResolvedValue(undefined);
    await identityCache.evictByProfileId(42);
    expect(cache.del).not.toHaveBeenCalled();
  });

  it('evictByProfileId deletes both entries when the reverse entry exists', async () => {
    cache.get.mockResolvedValue('uid-1');
    await identityCache.evictByProfileId(42);
    expect(cache.del).toHaveBeenCalledWith('uid-1');
    expect(cache.del).toHaveBeenCalledWith('profile:42');
  });
});
