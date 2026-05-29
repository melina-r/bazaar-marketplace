import { ForbiddenException, Injectable, Logger, NestMiddleware, OnModuleInit } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class StripeIpMiddleware implements NestMiddleware, OnModuleInit {
  private readonly logger = new Logger(StripeIpMiddleware.name);
  private stripeIps: string[] = [];

  async onModuleInit() {
    try {
      const res = await fetch('https://stripe.com/files/ips/ips_webhooks.json');
      const json = (await res.json()) as { WEBHOOKS: string[] };
      this.stripeIps = json.WEBHOOKS;
      this.logger.log(`Loaded ${this.stripeIps.length} Stripe webhook IPs`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Failed to fetch Stripe IPs, all event updates will be blocked: ${message}`);
    }
  }

  use(req: Request, _res: Response, next: NextFunction) {
    const clientIp =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ?? req.ip ?? '';

    if (!this.isAllowed(clientIp)) {
      throw new ForbiddenException('IP not allowed');
    }
    next();
  }

  private isAllowed(ip: string): boolean {
    return this.stripeIps.some((cidr) => {
      if (!cidr.includes('/')) return cidr === ip;
      return cidr === `${ip}/32`;
    });
  }
}
