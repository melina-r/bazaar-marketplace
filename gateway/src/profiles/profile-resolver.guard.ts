import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ROLE } from '../auth/roles';
import type { RequestWithUser } from '../auth/request-with-user';
import { ProfileIdentityCache } from './profile-identity.cache';
import type { RequestWithProfile } from './request-with-profile';
import { ProfilesClient } from './profiles.client';

/** Los superadmin no tienen fila en bazaar-profiles (a diferencia de los admin, que sí). */
export const SUPERADMIN_SYNTHETIC_PROFILE_ID = 0;

@Injectable()
export class ProfileResolverGuard implements CanActivate {
  constructor(
    private readonly profileCache: ProfileIdentityCache,
    private readonly profiles: ProfilesClient,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    // It needs FirebaseAuthGuard to set req.user before, so it can work
    const uid = req.user?.uid;
    if (!uid) return false;

    if (req.user?.role === ROLE.SUPERADMIN) {
      (req as RequestWithProfile).profileId = SUPERADMIN_SYNTHETIC_PROFILE_ID;
      return true;
    }

    const cached = await this.profileCache.getProfileId(uid);
    if (cached !== undefined) {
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
    await this.profileCache.setProfileId(uid, data.id);
    return true;
  }
}
