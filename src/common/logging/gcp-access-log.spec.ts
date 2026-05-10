import type { ConfigService } from '@nestjs/config';
import { buildGoogleCloudTraceResourceString, shouldUseStructuredLogging } from './gcp-access-log';

describe('gcp-access-log', () => {
  describe('shouldUseStructuredLogging', () => {
    const makeConfig = (get: (k: string) => string | undefined): ConfigService =>
      ({ get: (key: string) => get(key) }) as ConfigService;

    const savedKService = process.env.K_SERVICE;

    afterEach(() => {
      if (savedKService === undefined) delete process.env.K_SERVICE;
      else process.env.K_SERVICE = savedKService;
    });

    it('returns true when LOG_STRUCTURED=true', () => {
      delete process.env.K_SERVICE;
      expect(
        shouldUseStructuredLogging(
          makeConfig((k) => (k === 'LOG_STRUCTURED' ? 'true' : undefined)),
        ),
      ).toBe(true);
    });

    it('returns false when LOG_STRUCTURED=false', () => {
      delete process.env.K_SERVICE;
      expect(
        shouldUseStructuredLogging(
          makeConfig((k) => (k === 'LOG_STRUCTURED' ? 'false' : undefined)),
        ),
      ).toBe(false);
    });

    it('defaults to true on Cloud Run when LOG_STRUCTURED unset', () => {
      process.env.K_SERVICE = 'bazaar-gateway';
      expect(shouldUseStructuredLogging(makeConfig(() => undefined))).toBe(true);
    });

    it('defaults to false locally when LOG_STRUCTURED unset and no K_SERVICE', () => {
      delete process.env.K_SERVICE;
      expect(shouldUseStructuredLogging(makeConfig(() => undefined))).toBe(false);
    });
  });

  describe('buildGoogleCloudTraceResourceString', () => {
    it('builds logging.googleapis.com trace resource', () => {
      expect(buildGoogleCloudTraceResourceString('abc123/456;o=1', 'my-proj')).toBe(
        'projects/my-proj/traces/abc123',
      );
    });

    it('returns undefined without project', () => {
      expect(buildGoogleCloudTraceResourceString('abc/1', undefined)).toBeUndefined();
    });
  });
});
