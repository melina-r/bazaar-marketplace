import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { resolveCloudRunAudience } from '../../gcp/cloud-run-audience';
import { GcpIdTokenService } from '../../gcp/gcp-id-token.service';

export type UpstreamRequest = {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
};

export class UpstreamHttp {
  constructor(
    private readonly http: HttpService,
    private readonly gcpIdToken: GcpIdTokenService,
    private readonly base: string,
    private readonly audience: string,
  ) {}

  async request<T>(opts: UpstreamRequest): Promise<T> {
    const authorization = await this.gcpIdToken.getAuthorizationHeader(this.audience);
    const headers: Record<string, string> = {
      Authorization: authorization,
      ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...opts.headers,
    };
    try {
      const { data } = await firstValueFrom(
        this.http.request<T>({
          url: `${this.base}${opts.path}`,
          method: opts.method,
          headers,
          data: opts.body,
        }),
      );
      return data;
    } catch (err) {
      this.rethrow(err);
    }
  }

  private rethrow(error: unknown): never {
    if (!isAxiosError(error) || error.response === undefined) {
      throw error;
    }
    const res = error.response;
    const data = res.data as unknown;
    const body = data == null ? { detail: error.message } : data;
    throw new HttpException(body as string | Record<string, unknown>, res.status);
  }
}

@Injectable()
export class UpstreamHttpFactory {
  constructor(
    private readonly http: HttpService,
    private readonly gcpIdToken: GcpIdTokenService,
    private readonly config: ConfigService,
  ) {}

  forUpstream(urlEnv: string, audienceEnv?: string): UpstreamHttp {
    const upstream = this.config.getOrThrow<string>(urlEnv);
    const audienceOverride = audienceEnv ? this.config.get<string>(audienceEnv) : undefined;
    const audience = resolveCloudRunAudience(upstream, audienceOverride);
    return new UpstreamHttp(this.http, this.gcpIdToken, upstream.replace(/\/$/, ''), audience);
  }
}
