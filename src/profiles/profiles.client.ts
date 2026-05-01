import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { BAZAAR_PROFILES_UPSTREAM } from './profiles.openapi';
import type {
  CreateUserProfileRequestDto,
  SingleUserProfileResponseDto,
  UpdateUserProfileRequestDto,
} from './dto';

@Injectable()
export class ProfilesClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('PROFILES_UPSTREAM_URL', 'PROFILES_AUDIENCE');
  }

  createUserProfile(
    endUserId: string,
    body: CreateUserProfileRequestDto,
  ): Promise<SingleUserProfileResponseDto> {
    return this.upstream.request<SingleUserProfileResponseDto>({
      method: 'POST',
      path: BAZAAR_PROFILES_UPSTREAM.createUserProfile.path,
      headers: { 'X-End-User-Id': endUserId },
      body,
    });
  }

  getMyUserProfile(endUserId: string): Promise<SingleUserProfileResponseDto> {
    return this.upstream.request<SingleUserProfileResponseDto>({
      method: 'GET',
      path: BAZAAR_PROFILES_UPSTREAM.getMyUserProfile.path,
      headers: { 'X-End-User-Id': endUserId },
    });
  }

  getUserProfileById(user_profile_id: number): Promise<SingleUserProfileResponseDto> {
    const path = BAZAAR_PROFILES_UPSTREAM.getUserProfileById.path.replace(
      '{user_profile_id}',
      String(user_profile_id),
    );
    return this.upstream.request<SingleUserProfileResponseDto>({
      method: 'GET',
      path,
    });
  }

  updateUserProfileById(
    endUserId: string,
    user_profile_id: number,
    body: UpdateUserProfileRequestDto,
  ): Promise<SingleUserProfileResponseDto> {
    const path = BAZAAR_PROFILES_UPSTREAM.updateUserProfileById.path.replace(
      '{user_profile_id}',
      String(user_profile_id),
    );
    return this.upstream.request<SingleUserProfileResponseDto>({
      method: 'PUT',
      path,
      headers: { 'X-End-User-Id': endUserId },
      body,
    });
  }
}
