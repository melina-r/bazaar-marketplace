import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import type { RequestWithUser } from '../auth/request-with-user';
import type { RequestWithProfile } from './request-with-profile';
import { ProfilesClient } from './profiles.client';

@Injectable()
export class ProfileResolverGuard implements CanActivate {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    private readonly profiles: ProfilesClient,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    // It needs FirebaseAuthGuard to set req.user before, so it can work
    const uid = req.user?.uid;
    if (!uid) return false;

    const cached = await this.cache.get<number>(uid);
    if (cached !== undefined && cached !== null) {
      (req as RequestWithProfile).profileId = cached;
      return true;
    }

    // On cache miss, fetch from Profiles service and cache it for future use
    const { data } = await this.profiles.requireMyUserProfile(uid, req.user?.role);

    // If the email in the profile service is different from Firebase, update it to keep them in sync
    const firebaseEmail = req.user?.email;
    if (firebaseEmail && (!('email' in data) || data.email !== firebaseEmail)) {
      await this.profiles.updateUserProfileById(
        uid,
        req.user?.role,
        data.id,
        { ...data, email: firebaseEmail },
        undefined,
      );
    }

    (req as RequestWithProfile).profileId = data.id;
    await this.cache.set(uid, data.id);
    return true;
  }
}
