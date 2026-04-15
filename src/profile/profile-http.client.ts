import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { GcpIdTokenService } from '../gcp/gcp-id-token.service';
import type { ProfileClient } from './profile-client.interface';

@Injectable()
export class ProfileHttpClient implements ProfileClient {
  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly gcpIdToken: GcpIdTokenService,
  ) {}

  private upstreamBase(): string {
    return this.config.getOrThrow<string>('UPSTREAM_URL').replace(/\/$/, '');
  }

  async forwardGetMyProfile(): Promise<unknown> {
    const url = `${this.upstreamBase()}/api/v1/profile`;
    const authorization = await this.gcpIdToken.getAuthorizationHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.get<unknown>(url, { headers: { Authorization: authorization } }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async forwardPutMyProfile(body: unknown): Promise<unknown> {
    const url = `${this.upstreamBase()}/api/v1/profile`;
    const authorization = await this.gcpIdToken.getAuthorizationHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.put<unknown>(url, body, {
          headers: {
            Authorization: authorization,
            'Content-Type': 'application/json',
          },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  /** Upstream respondió con status: lo devolvemos tal cual vía Nest. Si no hay respuesta (red, timeout), el error sigue como vino. */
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
