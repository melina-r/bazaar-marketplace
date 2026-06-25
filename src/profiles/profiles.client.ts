import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import FormData from 'form-data';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import type { Role } from '../auth/roles';
import { ROLE } from '../auth/roles';
import { BAZAAR_PROFILES_UPSTREAM } from './profiles.openapi';
import type { ProfileMultipartUploadedFile } from './profile-upload.types';
import type {
  CreateUserProfileRequestDto,
  MetricsInterval,
  MultipleUserProfilesResponseDto,
  SingleUserProfileResponseDto,
  UpdateUserProfileRequestDto,
  UserMetricsResponseDto,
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

  // Deny access to profiles/me if profile is blocked or does not exists
  // Not existing user shouldnt happen on prod because of FirebaseAuthGuard, but just in case we handle it. Usefulll for testing.
  async requireMyUserProfile(userId: string, role?: Role): Promise<SingleUserProfileResponseDto> {
    let result: SingleUserProfileResponseDto;
    try {
      result = await this.getMyUserProfile(userId, role);
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === HttpStatus.NOT_FOUND) {
        throw new UnauthorizedException('User profile not found');
      }
      throw error;
    }
    if ('isBlocked' in result.data && result.data.isBlocked) {
      throw new UnauthorizedException('User profile is blocked');
    }
    return result;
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

  getUsernameByProfileId(
    userId: string,
    role: Role | undefined,
    user_profile_id: number,
  ): Promise<{ username: string }> {
    const path = this.upstream.buildPath(BAZAAR_PROFILES_UPSTREAM.getUsernameByProfileId.path, {
      user_profile_id,
    });
    return this.upstream.get<{ username: string }>(path, this.identity(userId, role));
  }

  updateUserProfileById(
    userId: string,
    role: Role | undefined,
    user_profile_id: number,
    body: UpdateUserProfileRequestDto,
    file: ProfileMultipartUploadedFile | undefined,
  ): Promise<SingleUserProfileResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PROFILES_UPSTREAM.updateUserProfileById.path, {
      user_profile_id,
    });
    const form = new FormData();
    if (body.username !== undefined) form.append('username', body.username);
    if (body.email !== undefined) form.append('email', body.email);
    if (body.firstName !== undefined) form.append('firstName', body.firstName);
    if (body.lastName !== undefined) form.append('lastName', body.lastName);
    if (body.imageUri !== undefined) form.append('imageUri', body.imageUri);
    if (body.dni !== undefined) form.append('dni', body.dni);
    if (body.location !== undefined) form.append('location', body.location);
    if (body.description !== undefined) form.append('description', body.description);
    if (file) {
      form.append('image', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
      });
    }
    return this.upstream.put<SingleUserProfileResponseDto>(path, form, {
      ...this.identity(userId, role),
      ...form.getHeaders(),
    });
  }

  async adminBlockUserProfile(
    userId: string,
    role: Role | undefined,
    user_profile_id: number,
  ): Promise<void> {
    const path = this.upstream.buildPath(BAZAAR_PROFILES_UPSTREAM.adminBlockUserProfile.path, {
      user_profile_id,
    });
    await this.upstream.post<unknown>(path, undefined, this.identity(userId, role));
  }

  async adminActivateUserProfile(
    userId: string,
    role: Role | undefined,
    user_profile_id: number,
  ): Promise<void> {
    const path = this.upstream.buildPath(BAZAAR_PROFILES_UPSTREAM.adminActivateUserProfile.path, {
      user_profile_id,
    });
    await this.upstream.post<unknown>(path, undefined, this.identity(userId, role));
  }

  adminGetUserProfiles(
    userId: string,
    role: Role | undefined,
    page = 1,
    pageSize = 20,
    filters?: { name?: string },
  ): Promise<MultipleUserProfilesResponseDto> {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('pageSize', String(pageSize));
    if (filters?.name !== undefined) params.set('name', filters.name);
    const path = `${BAZAAR_PROFILES_UPSTREAM.adminGetUserProfiles.path}?${params.toString()}`;
    return this.upstream.get<MultipleUserProfilesResponseDto>(path, this.identity(userId, role));
  }

  adminGetUserMetrics(
    userId: string,
    role: Role | undefined,
    query: { startDate: string; endDate: string; interval: MetricsInterval },
  ): Promise<UserMetricsResponseDto> {
    const params = new URLSearchParams({
      startDate: query.startDate,
      endDate: query.endDate,
      interval: query.interval,
    });
    const path = `${BAZAAR_PROFILES_UPSTREAM.getUserMetrics.path}?${params.toString()}`;
    return this.upstream.get<UserMetricsResponseDto>(path, this.identity(userId, role));
  }
}
