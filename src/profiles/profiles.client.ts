import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import type { Role } from '../auth/roles';
import { ROLE } from '../auth/roles';
import { BAZAAR_PROFILES_UPSTREAM } from './profiles.openapi';
import type {
  CreateUserProfileRequestDto,
  MultipleUserProfilesResponseDto,
  SingleUserProfileResponseDto,
  UpdateUserProfileRequestDto,
} from './dto';

@Injectable()
export class ProfilesClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('PROFILES_UPSTREAM_URL', 'PROFILES_AUDIENCE');
  }

  /**
   * OpenAPI upstream: `X-User-ID` y `X-User-Role` obligatorios; `UserRole` solo admite
   * `admin` | `customer` (p.ej. `superadmin` → `admin`).
   */
  private identity(userId: string, role?: Role): Record<string, string> {
    const upstreamRole = role === ROLE.SUPERADMIN ? ROLE.ADMIN : (role ?? ROLE.CUSTOMER);
    return { 'X-User-ID': userId, 'X-User-Role': upstreamRole };
  }

  createUserProfile(
    userId: string,
    role: Role | undefined,
    body: CreateUserProfileRequestDto,
  ): Promise<SingleUserProfileResponseDto> {
    return this.upstream.post<SingleUserProfileResponseDto>(
      BAZAAR_PROFILES_UPSTREAM.createUserProfile.path,
      body,
      this.identity(userId, role),
    );
  }

  getMyUserProfile(userId: string, role?: Role): Promise<SingleUserProfileResponseDto> {
    return this.upstream.get<SingleUserProfileResponseDto>(
      BAZAAR_PROFILES_UPSTREAM.getMyUserProfile.path,
      this.identity(userId, role),
    );
  }

  getUserProfileById(
    userId: string,
    role: Role | undefined,
    user_profile_id: number,
  ): Promise<SingleUserProfileResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PROFILES_UPSTREAM.getUserProfileById.path, {
      user_profile_id,
    });
    return this.upstream.get<SingleUserProfileResponseDto>(path, this.identity(userId, role));
  }

  updateUserProfileById(
    userId: string,
    role: Role | undefined,
    user_profile_id: number,
    body: UpdateUserProfileRequestDto,
  ): Promise<SingleUserProfileResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PROFILES_UPSTREAM.updateUserProfileById.path, {
      user_profile_id,
    });
    return this.upstream.put<SingleUserProfileResponseDto>(path, body, this.identity(userId, role));
  }

  adminGetUserProfiles(
    userId: string,
    role: Role | undefined,
    page = 1,
    pageSize = 20,
  ): Promise<MultipleUserProfilesResponseDto> {
    const path = `${BAZAAR_PROFILES_UPSTREAM.adminGetUserProfiles.path}?page=${encodeURIComponent(
      String(page),
    )}&pageSize=${encodeURIComponent(String(pageSize))}`;
    return this.upstream.get<MultipleUserProfilesResponseDto>(path, this.identity(userId, role));
  }
}
