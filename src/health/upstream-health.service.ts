import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';

/** Microservicios del bazar que exponen probes en la raíz (`/livez`, `/readyz`). */
export enum UpstreamProbeService {
  products = 'products',
  profiles = 'profiles',
  carts = 'carts',
  wishlists = 'wishlists',
  orders = 'orders',
  reviews = 'reviews',
  payments = 'payments',
  notifications = 'notifications',
}

export type UpstreamProbeKind = 'livez' | 'readyz';

const UPSTREAM_ENV_BY_SERVICE: Record<
  UpstreamProbeService,
  { urlEnv: string; audienceEnv?: string }
> = {
  [UpstreamProbeService.products]: {
    urlEnv: 'PRODUCTS_UPSTREAM_URL',
    audienceEnv: 'PRODUCTS_AUDIENCE',
  },
  [UpstreamProbeService.profiles]: {
    urlEnv: 'PROFILES_UPSTREAM_URL',
    audienceEnv: 'PROFILES_AUDIENCE',
  },
  [UpstreamProbeService.carts]: {
    urlEnv: 'CARTS_UPSTREAM_URL',
    audienceEnv: 'CARTS_AUDIENCE',
  },
  [UpstreamProbeService.wishlists]: {
    urlEnv: 'WISHLISTS_UPSTREAM_URL',
    audienceEnv: 'WISHLISTS_AUDIENCE',
  },
  [UpstreamProbeService.orders]: {
    urlEnv: 'ORDERS_UPSTREAM_URL',
    audienceEnv: 'ORDERS_AUDIENCE',
  },
  [UpstreamProbeService.reviews]: {
    urlEnv: 'REVIEWS_UPSTREAM_URL',
    audienceEnv: 'REVIEWS_AUDIENCE',
  },
  [UpstreamProbeService.payments]: {
    urlEnv: 'PAYMENTS_UPSTREAM_URL',
  },
  [UpstreamProbeService.notifications]: {
    urlEnv: 'NOTIFICATIONS_UPSTREAM_URL',
    audienceEnv: 'NOTIFICATIONS_AUDIENCE',
  },
};

@Injectable()
export class UpstreamHealthService {
  constructor(
    private readonly config: ConfigService,
    private readonly upstreamFactory: UpstreamHttpFactory,
  ) {}

  private buildClient(service: UpstreamProbeService): UpstreamHttp {
    const { urlEnv, audienceEnv } = UPSTREAM_ENV_BY_SERVICE[service];
    const baseUrl = this.config.get<string>(urlEnv)?.trim();
    if (!baseUrl) {
      throw new ServiceUnavailableException({
        service,
        detail: `Variable de entorno ${urlEnv} no configurada; no se puede consultar el upstream.`,
      });
    }
    return this.upstreamFactory.forUpstream(urlEnv, audienceEnv);
  }

  /**
   * GET `/livez` o `/readyz` en el upstream, con auth de Cloud Run (mismo mecanismo que el resto del gateway).
   */
  async probe(service: UpstreamProbeService, kind: UpstreamProbeKind): Promise<unknown> {
    const client = this.buildClient(service);
    const path = kind === 'livez' ? '/livez' : '/readyz';
    return client.get<unknown>(path);
  }
}
