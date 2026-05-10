import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable, Logger } from '@nestjs/common';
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
  private readonly logger = new Logger(UpstreamHttp.name);

  constructor(
    private readonly http: HttpService,
    private readonly gcpIdToken: GcpIdTokenService,
    private readonly base: string,
    private readonly audience: string,
  ) {}

  async request<T>(opts: UpstreamRequest): Promise<T> {
    const authorization = await this.gcpIdToken.getAuthorizationHeader(this.audience);
    // Solo seteamos Content-Type: application/json por default si el caller no lo definio.
    // Para multipart/form-data (ej. upload de imagenes) el caller pasa su propio Content-Type
    // con boundary y no hay que pisarlo.
    const callerHasContentType = Object.keys(opts.headers ?? {}).some(
      (k) => k.toLowerCase() === 'content-type',
    );
    const headers: Record<string, string> = {
      Authorization: authorization,
      ...(opts.body !== undefined && !callerHasContentType
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...opts.headers,
    };

    const role = opts.headers?.['X-User-Role'];
    if (role) {
      this.logger.log(`[Upstream] ${opts.method} ${this.base}${opts.path} X-User-Role=${role}`);
    }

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

  get<T>(path: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ method: 'GET', path, headers });
  }

  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ method: 'POST', path, body, headers });
  }

  put<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ method: 'PUT', path, body, headers });
  }

  delete<T>(path: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>({ method: 'DELETE', path, headers });
  }

  buildPath(template: string, params: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (_, key: string) => {
      const value = params[key];
      if (value === undefined) {
        throw new Error(`Missing path param "${key}" for template "${template}"`);
      }
      return encodeURIComponent(String(value));
    });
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
