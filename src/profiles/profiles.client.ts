import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { resolveCloudRunAudience } from '../gcp/cloud-run-audience';
import { GcpIdTokenService } from '../gcp/gcp-id-token.service';
import type {
  CreateUserProfileRequestDto,
  SingleUserProfileResponseDto,
  UpdateUserProfileRequestDto,
} from './dto';
import { BAZAAR_PROFILES_UPSTREAM } from './profiles.openapi';

@Injectable()
export class ProfilesClient {
  private readonly upstreamBase: string;
  private readonly audience: string;

  constructor(
    private readonly http: HttpService,
    private readonly gcpIdToken: GcpIdTokenService,
    config: ConfigService,
  ) {
    const upstream = config.getOrThrow<string>('PROFILES_UPSTREAM_URL');
    this.upstreamBase = upstream.replace(/\/$/, '');
    this.audience = resolveCloudRunAudience(upstream, config.get<string>('PROFILES_AUDIENCE'));
  }

  private authHeader(): Promise<string> {
    return this.gcpIdToken.getAuthorizationHeader(this.audience);
  }

  async createUserProfile(
    endUserId: string,
    body: CreateUserProfileRequestDto,
  ): Promise<SingleUserProfileResponseDto> {
    const url = `${this.upstreamBase}${BAZAAR_PROFILES_UPSTREAM.createUserProfile.path}`;
    const authorization = await this.authHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.post<SingleUserProfileResponseDto>(url, body, {
          headers: {
            Authorization: authorization,
            'Content-Type': 'application/json',
            'X-End-User-Id': endUserId,
          },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async getMyUserProfile(endUserId: string): Promise<SingleUserProfileResponseDto> {
    const url = `${this.upstreamBase}${BAZAAR_PROFILES_UPSTREAM.getMyUserProfile.path}`;
    const authorization = await this.authHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.get<SingleUserProfileResponseDto>(url, {
          headers: { Authorization: authorization, 'X-End-User-Id': endUserId },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async getUserProfileById(user_profile_id: number): Promise<SingleUserProfileResponseDto> {
    const path = BAZAAR_PROFILES_UPSTREAM.getUserProfileById.path.replace(
      '{user_profile_id}',
      String(user_profile_id),
    );
    const url = `${this.upstreamBase}${path}`;
    const authorization = await this.authHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.get<SingleUserProfileResponseDto>(url, {
          headers: { Authorization: authorization },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async updateUserProfileById(
    endUserId: string,
    user_profile_id: number,
    body: UpdateUserProfileRequestDto,
  ): Promise<SingleUserProfileResponseDto> {
    const path = BAZAAR_PROFILES_UPSTREAM.updateUserProfileById.path.replace(
      '{user_profile_id}',
      String(user_profile_id),
    );
    const url = `${this.upstreamBase}${path}`;
    const authorization = await this.authHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.put<SingleUserProfileResponseDto>(url, body, {
          headers: {
            Authorization: authorization,
            'Content-Type': 'application/json',
            'X-End-User-Id': endUserId,
          },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  private rethrowUpstreamHttp(error: unknown): never {
    if (!isAxiosError(error) || error.response === undefined) {
      throw error;
    }
    const res = error.response;
    const status = res.status;
    const data = res.data as unknown;
    const body = data == null ? { detail: error.message } : data;
    throw new HttpException(body as string | Record<string, unknown>, status);
  }
}
