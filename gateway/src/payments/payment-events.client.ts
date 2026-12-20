import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { BAZAAR_PAYMENTS_UPSTREAM } from './payment-events.openapi';

@Injectable()
export class PaymentsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('PAYMENTS_UPSTREAM_URL');
  }

  forwardWebhook(rawBody: Buffer, stripeSignature: string): Promise<unknown> {
    return this.upstream.request({
      method: 'POST',
      path: BAZAAR_PAYMENTS_UPSTREAM.forwardWebhook.path,
      body: rawBody,
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': stripeSignature,
      },
    });
  }
}
