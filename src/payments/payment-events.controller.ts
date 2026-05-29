import { Controller, Headers, HttpCode, Post, Req } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { PaymentsClient } from './payment-events.client';

@Controller('api/payments')
@SkipThrottle()
export class PaymentsController {
  constructor(private readonly client: PaymentsClient) {}

  @Post('events')
  @HttpCode(200)
  forwardWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') stripeSignature: string,
  ) {
    return this.client.forwardWebhook(req.rawBody!, stripeSignature);
  }
}
