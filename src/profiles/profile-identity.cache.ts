import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

/**
 * Mantiene un índice reverso (`profileId -> uid`) junto al forward (`uid -> profileId`)
 * para poder invalidar por `profileId` cuando un admin bloquea/activa un perfil, sin
 * pedirle al upstream el `uid` (que además es ambiguo: la respuesta puede no incluir
 * `userId` según la visibilidad del perfil consultado).
 */
@Injectable()
export class ProfileIdentityCache {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  private reverseKey(profileId: number): string {
    return `profile:${profileId}`;
  }

  async getProfileId(uid: string): Promise<number | undefined> {
    return this.cache.get<number>(uid);
  }

  async setProfileId(uid: string, profileId: number): Promise<void> {
    await Promise.all([
      this.cache.set(uid, profileId),
      this.cache.set(this.reverseKey(profileId), uid),
    ]);
  }

  async evictByProfileId(profileId: number): Promise<void> {
    const uid = await this.cache.get<string>(this.reverseKey(profileId));
    if (uid === undefined) return;
    await Promise.all([this.cache.del(uid), this.cache.del(this.reverseKey(profileId))]);
  }
}
