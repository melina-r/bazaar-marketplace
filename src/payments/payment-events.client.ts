import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';

@Injectable()
export class PaymentsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('PAYMENTS_SERVICE_URL');
  }

  forwardWebhook(rawBody: Buffer, stripeSignature: string): Promise<unknown> {
    return this.upstream.request({
      method: 'POST',
      path: '/payments/events',
      body: rawBody,
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': stripeSignature,
      },
    });
  }
}
