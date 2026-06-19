import { ForbiddenException } from '@nestjs/common';
import { StripeIpMiddleware } from './stripe-ip.middleware';

const STRIPE_IPS = ['54.187.174.169', '54.187.205.235'];

function mockFetch(ips: string[]) {
  jest.spyOn(global, 'fetch').mockResolvedValueOnce({
    json: () => Promise.resolve({ WEBHOOKS: ips }),
  } as Response);
}

function makeReq(ip: string, forwarded?: string) {
  return {
    headers: forwarded ? { 'x-forwarded-for': forwarded } : {},
    ip,
  } as unknown as import('express').Request;
}

describe('StripeIpMiddleware', () => {
  let middleware: StripeIpMiddleware;
  let next: jest.Mock;

  beforeEach(() => {
    middleware = new StripeIpMiddleware();
    next = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('onModuleInit', () => {
    it('loads the IP list from Stripe', async () => {
      mockFetch(STRIPE_IPS);
      await middleware.onModuleInit();
      expect(fetch).toHaveBeenCalledWith('https://stripe.com/files/ips/ips_webhooks.json');
    });

    it('does not throw when fetch fails and logs the error message', async () => {
      jest.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('network error'));
      const warnSpy = jest.spyOn(middleware['logger'], 'warn');
      await expect(middleware.onModuleInit()).resolves.not.toThrow();
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('network error'));
    });
  });

  describe('use — IP list unavailable (fail-closed)', () => {
    it('blocks any IP when list failed to load', async () => {
      jest.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('network error'));
      await middleware.onModuleInit();
      expect(() => middleware.use(makeReq('1.2.3.4'), {} as never, next)).toThrow(
        ForbiddenException,
      );
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('development environment', () => {
    beforeEach(async () => {
      process.env.ENVIRONMENT = 'development';
      mockFetch(STRIPE_IPS);
      await middleware.onModuleInit();
    });

    afterEach(() => {
      delete process.env.ENVIRONMENT;
    });

    it('allows 127.0.0.1 for Stripe CLI', () => {
      middleware.use(makeReq('127.0.0.1'), {} as never, next);
      expect(next).toHaveBeenCalled();
    });

    it('allows ::1 for Stripe CLI', () => {
      middleware.use(makeReq('::1'), {} as never, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('use — IP list loaded', () => {
    beforeEach(async () => {
      mockFetch(STRIPE_IPS);
      await middleware.onModuleInit();
    });

    it('allows a request from an IP in the list', () => {
      middleware.use(makeReq(STRIPE_IPS[0]), {} as never, next);
      expect(next).toHaveBeenCalled();
    });

    it('blocks a request from an IP not in the list', () => {
      expect(() => middleware.use(makeReq('1.2.3.4'), {} as never, next)).toThrow(
        ForbiddenException,
      );
      expect(next).not.toHaveBeenCalled();
    });

    it('reads the client IP from X-Forwarded-For (first entry)', () => {
      const req = makeReq('10.0.0.1', `${STRIPE_IPS[0]}, 10.0.0.1`);
      middleware.use(req, {} as never, next);
      expect(next).toHaveBeenCalled();
    });

    it('blocks when X-Forwarded-For first entry is not allowed', () => {
      const req = makeReq(STRIPE_IPS[0], `1.2.3.4, ${STRIPE_IPS[0]}`);
      expect(() => middleware.use(req, {} as never, next)).toThrow(ForbiddenException);
    });

    it('falls back to req.ip when X-Forwarded-For is absent', () => {
      middleware.use(makeReq(STRIPE_IPS[1]), {} as never, next);
      expect(next).toHaveBeenCalled();
    });
  });
});
