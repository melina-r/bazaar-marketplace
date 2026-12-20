import { resolveCloudRunAudience } from './cloud-run-audience';

describe('resolveCloudRunAudience', () => {
  it('usa CLOUDRUN_AUDIENCE cuando viene definido', () => {
    expect(resolveCloudRunAudience('http://ignored', 'https://custom.audience/')).toBe(
      'https://custom.audience',
    );
  });

  it('por defecto usa el origin de UPSTREAM_URL', () => {
    expect(resolveCloudRunAudience('https://svc-abc-uc.a.run.app/v1/foo', undefined)).toBe(
      'https://svc-abc-uc.a.run.app',
    );
  });
});
