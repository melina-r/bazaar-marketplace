import type { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import type { GcpIdTokenService } from '../../gcp/gcp-id-token.service';
import { UpstreamHttp } from './upstream-http.service';

describe('UpstreamHttp.request — Content-Type handling', () => {
  let httpRequest: jest.Mock;
  let upstream: UpstreamHttp;

  beforeEach(() => {
    httpRequest = jest.fn().mockReturnValue(of({ data: { ok: true } }));
    const httpService = { request: httpRequest } as unknown as HttpService;
    const gcpIdToken = {
      getAuthorizationHeader: jest.fn().mockResolvedValue('Bearer test-token'),
    } as unknown as GcpIdTokenService;
    upstream = new UpstreamHttp(httpService, gcpIdToken, 'http://upstream', 'aud');
  });

  const lastHeaders = (): Record<string, string> =>
    (httpRequest.mock.calls[0][0] as { headers: Record<string, string> }).headers;

  it('GET sin body: no agrega Content-Type, sí Authorization', async () => {
    await upstream.get('/foo');

    const headers = lastHeaders();
    expect(headers.Authorization).toBe('Bearer test-token');
    expect(headers).not.toHaveProperty('Content-Type');
    expect(headers).not.toHaveProperty('content-type');
  });

  it('POST con body y sin Content-Type del caller: agrega application/json por default', async () => {
    await upstream.post('/foo', { a: 1 });

    expect(lastHeaders()['Content-Type']).toBe('application/json');
  });

  it('POST con body y Content-Type del caller: respeta el del caller', async () => {
    await upstream.post('/foo', 'body', {
      'Content-Type': 'multipart/form-data; boundary=xyz',
    });

    expect(lastHeaders()['Content-Type']).toBe('multipart/form-data; boundary=xyz');
  });

  it('POST con body y "content-type" en lowercase del caller: respeta (case-insensitive)', async () => {
    await upstream.post('/foo', 'body', { 'content-type': 'text/plain' });

    const headers = lastHeaders();
    expect(headers['content-type']).toBe('text/plain');
    expect(headers).not.toHaveProperty('Content-Type');
  });
});
