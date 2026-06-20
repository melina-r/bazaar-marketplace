jest.mock('../src/auth/firebase/firebase-admin', () => {
  const getUser = jest.fn();
  const setCustomUserClaims = jest.fn();
  const revokeRefreshTokens = jest.fn();
  return {
    getFirebaseAuth: () => ({ getUser, setCustomUserClaims, revokeRefreshTokens }),
    __mock: { getUser, setCustomUserClaims, revokeRefreshTokens },
  };
});

import { HttpModule } from '@nestjs/axios';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import request from 'supertest';
import { AdminModule } from '../src/admin/admin.module';
import { AuthModule } from '../src/auth/auth.module';
import { ROLE, type Role } from '../src/auth/roles';
import { TOKEN_VERIFIER } from '../src/auth/token-verifier.interface';
import { GcpIdTokenService } from '../src/gcp/gcp-id-token.service';
import { HttpExceptionFilter } from '../src/http-exception/http-exception.filter';

/**
 * Foco de este test: confirmar que el bug de frescura del cache de ProfileResolverGuard
 * está resuelto. Un perfil bloqueado debe quedar sin acceso desde el próximo request,
 * sin esperar al TTL del cache de identidad (ver plan-2-isblocked-cache-freshness.md).
 */
describe('bazaar-gateway → invalidación de cache al bloquear/activar un perfil (e2e)', () => {
  let app: INestApplication;
  let server: Server;
  let upstreamBase: string;
  const verifyIdToken = jest.fn();
  const blockedProfileIds = new Set<number>();
  const received: Array<{ method: string; url: string }> = [];

  // Cada caller tiene su propio profileId (`id = ${uid}` en el upstream mockeado), así los
  // tests no comparten entradas de cache entre sí y no dependen del orden de ejecución.
  const TARGET_PROFILE_ID = 999;

  function callerProfileId(uid: string): number {
    return Number(uid.replace(/\D/g, '')) || uid.length;
  }

  function asUser(uid: string, role?: Role) {
    verifyIdToken.mockResolvedValueOnce({ uid, email: `${uid}@e.com`, role });
  }

  beforeAll(async () => {
    server = createServer((req, res) => {
      received.push({ method: req.method ?? '', url: req.url ?? '' });

      const urlPath = (req.url ?? '').split('?')[0] ?? '';

      if (req.method === 'GET' && urlPath === '/user-profiles/me') {
        const uid = req.headers['x-user-id'] as string;
        const profileId = callerProfileId(uid);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            data: {
              id: profileId,
              userId: uid,
              username: 'u',
              email: `${uid}@e.com`,
              firstName: 'f',
              lastName: 'l',
              imageUri: 'img',
              dni: 'dni',
              location: 'loc',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              isBlocked: blockedProfileIds.has(profileId),
            },
          }),
        );
        return;
      }

      if (req.method === 'GET' && /^\/user-profiles\/\d+$/.test(urlPath)) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            data: {
              id: TARGET_PROFILE_ID,
              username: 'target',
              firstName: 'f',
              lastName: 'l',
              imageUri: 'img',
              since: new Date().toISOString(),
            },
          }),
        );
        return;
      }

      const blockMatch = /^\/admin\/user-profiles\/(\d+)\/block$/.exec(urlPath);
      if (req.method === 'POST' && blockMatch) {
        blockedProfileIds.add(Number(blockMatch[1]));
        res.writeHead(204);
        res.end();
        return;
      }

      const activateMatch = /^\/admin\/user-profiles\/(\d+)\/activate$/.exec(urlPath);
      if (req.method === 'POST' && activateMatch) {
        blockedProfileIds.delete(Number(activateMatch[1]));
        res.writeHead(204);
        res.end();
        return;
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ detail: 'not found' }));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as AddressInfo;
    upstreamBase = `http://127.0.0.1:${addr.port}`;

    const moduleRef = await Test.createTestingModule({
      imports: [
        HttpModule,
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              PROFILES_UPSTREAM_URL: upstreamBase,
              PRODUCTS_UPSTREAM_URL: 'http://127.0.0.1:9',
              ORDERS_UPSTREAM_URL: 'http://127.0.0.1:9',
            }),
          ],
        }),
        AuthModule,
        AdminModule,
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({ verifyIdToken })
      .overrideProvider(GcpIdTokenService)
      .useValue({ getAuthorizationHeader: jest.fn().mockResolvedValue('Bearer e2e-id-token') })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    received.length = 0;
    blockedProfileIds.clear();
  });

  it('bloquear un perfil cacheado corta el acceso en el próximo request, sin esperar TTL', async () => {
    const uid = 'block-flow-uid';
    const profileId = callerProfileId(uid);

    asUser(uid, ROLE.CUSTOMER);
    await request(app.getHttpServer())
      .get(`/api/user-profiles/${TARGET_PROFILE_ID}`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);
    expect(received.some((r) => r.url === '/user-profiles/me')).toBe(true);

    asUser('admin-uid', ROLE.ADMIN);
    await request(app.getHttpServer())
      .post(`/api/admin/user-profiles/${profileId}/block`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(204);

    received.length = 0;
    asUser(uid, ROLE.CUSTOMER);
    await request(app.getHttpServer())
      .get(`/api/user-profiles/${TARGET_PROFILE_ID}`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(401);

    // La invalidación fuerza un cache miss: el guard vuelve a pegarle a /user-profiles/me.
    expect(received.some((r) => r.url === '/user-profiles/me')).toBe(true);
  });

  it('sin block de por medio, el segundo request usa el cache (una sola llamada a /user-profiles/me)', async () => {
    const uid = 'cache-hit-uid';

    asUser(uid, ROLE.CUSTOMER);
    await request(app.getHttpServer())
      .get(`/api/user-profiles/${TARGET_PROFILE_ID}`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);
    expect(received.filter((r) => r.url === '/user-profiles/me')).toHaveLength(1);

    received.length = 0;
    asUser(uid, ROLE.CUSTOMER);
    await request(app.getHttpServer())
      .get(`/api/user-profiles/${TARGET_PROFILE_ID}`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received.filter((r) => r.url === '/user-profiles/me')).toHaveLength(0);
  });

  it('activar un perfil nunca cacheado no rompe nada (204, sin llamadas extra de invalidación)', async () => {
    asUser('admin-uid', ROLE.ADMIN);
    await request(app.getHttpServer())
      .post(`/api/admin/user-profiles/${TARGET_PROFILE_ID}/activate`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(204);

    expect(received).toEqual([
      { method: 'POST', url: `/admin/user-profiles/${TARGET_PROFILE_ID}/activate` },
    ]);
  });
});
