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

const firebaseAdminMock: {
  __mock: {
    getUser: jest.Mock;
    setCustomUserClaims: jest.Mock;
    revokeRefreshTokens: jest.Mock;
  };
} = jest.requireMock('../src/auth/firebase/firebase-admin');

describe('bazaar-gateway → /api/admin (e2e contrato)', () => {
  let app: INestApplication;
  let profilesServer: Server;
  let profilesUpstreamBase: string;
  const verifyIdToken = jest.fn();
  const received: Array<{
    method: string;
    url: string;
    userId?: string;
    userRole?: string;
  }> = [];

  function asUser(uid: string, role?: Role) {
    verifyIdToken.mockResolvedValueOnce({ uid, email: `${uid}@e.com`, role });
  }

  beforeAll(async () => {
    profilesServer = createServer((req, res) => {
      received.push({
        method: req.method ?? '',
        url: req.url ?? '',
        userId: req.headers['x-user-id'] as string | undefined,
        userRole: req.headers['x-user-role'] as string | undefined,
      });

      const urlPath = (req.url ?? '').split('?')[0] ?? '';
      if (
        req.method === 'POST' &&
        /^\/admin\/user-profiles\/\d+\/(block|activate)$/.test(urlPath)
      ) {
        res.writeHead(204);
        res.end();
        return;
      }
      if (req.method === 'GET' && urlPath === '/admin/user-profiles') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ data: [], page: 1, pageSize: 20, count: 0 }));
        return;
      }
      if (req.method === 'GET' && urlPath === '/metrics/users') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({ total_users_overall: 10, total_users_by_interval: { '2026-01-01': 3 } }),
        );
        return;
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ detail: 'not found' }));
    });
    await new Promise<void>((resolve) => profilesServer.listen(0, '127.0.0.1', resolve));
    const addr = profilesServer.address() as AddressInfo;
    profilesUpstreamBase = `http://127.0.0.1:${addr.port}`;

    const moduleRef = await Test.createTestingModule({
      imports: [
        HttpModule,
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              PRODUCTS_UPSTREAM_URL: 'http://127.0.0.1:9',
              PROFILES_UPSTREAM_URL: profilesUpstreamBase,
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
      profilesServer.close((err) => (err ? reject(err) : resolve()));
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    received.length = 0;
  });

  describe('GET /api/admin/authenticate', () => {
    it('devuelve 204 cuando el rol es admin', async () => {
      asUser('admin-uid', ROLE.ADMIN);
      await request(app.getHttpServer())
        .get('/api/admin/authenticate')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(204);
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).not.toHaveBeenCalled();
    });

    it('devuelve 204 cuando el rol es superadmin', async () => {
      asUser('super-uid', ROLE.SUPERADMIN);
      await request(app.getHttpServer())
        .get('/api/admin/authenticate')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(204);
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).not.toHaveBeenCalled();
    });

    it('devuelve 403 y revoca refresh tokens cuando el rol es customer', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);
      await request(app.getHttpServer())
        .get('/api/admin/authenticate')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });

    it('devuelve 403 y revoca refresh tokens cuando el user no tiene rol', async () => {
      asUser('no-role-uid');
      await request(app.getHttpServer())
        .get('/api/admin/authenticate')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('no-role-uid');
    });

    it('devuelve 401 sin header Authorization', async () => {
      await request(app.getHttpServer()).get('/api/admin/authenticate').expect(401);
      expect(verifyIdToken).not.toHaveBeenCalled();
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).not.toHaveBeenCalled();
    });
  });

  describe('POST /api/admin/users', () => {
    it('devuelve 201 y setea el claim de admin cuando lo llama un superadmin', async () => {
      asUser('super-uid', ROLE.SUPERADMIN);
      firebaseAdminMock.__mock.getUser.mockResolvedValueOnce({ uid: 'target-uid' });

      const res = await request(app.getHttpServer())
        .post('/api/admin/users')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send({ uid: 'target-uid' })
        .expect(201);

      expect(res.body).toEqual({ uid: 'target-uid' });
      expect(firebaseAdminMock.__mock.getUser).toHaveBeenCalledWith('target-uid');
      expect(firebaseAdminMock.__mock.setCustomUserClaims).toHaveBeenCalledWith('target-uid', {
        role: ROLE.ADMIN,
      });
    });

    it('devuelve 403 cuando lo llama un admin (sólo superadmin permitido)', async () => {
      asUser('admin-uid', ROLE.ADMIN);
      await request(app.getHttpServer())
        .post('/api/admin/users')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send({ uid: 'target-uid' })
        .expect(403);
      expect(firebaseAdminMock.__mock.getUser).not.toHaveBeenCalled();
      expect(firebaseAdminMock.__mock.setCustomUserClaims).not.toHaveBeenCalled();
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('admin-uid');
    });

    it('devuelve 403 cuando lo llama un customer', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);
      await request(app.getHttpServer())
        .post('/api/admin/users')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send({ uid: 'target-uid' })
        .expect(403);
      expect(firebaseAdminMock.__mock.setCustomUserClaims).not.toHaveBeenCalled();
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });

    it('devuelve 400 cuando falta el uid en el body', async () => {
      asUser('super-uid', ROLE.SUPERADMIN);
      await request(app.getHttpServer())
        .post('/api/admin/users')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send({})
        .expect(400);
      expect(firebaseAdminMock.__mock.getUser).not.toHaveBeenCalled();
      expect(firebaseAdminMock.__mock.setCustomUserClaims).not.toHaveBeenCalled();
    });

    it('devuelve 404 cuando el user de Firebase target no existe', async () => {
      asUser('super-uid', ROLE.SUPERADMIN);
      firebaseAdminMock.__mock.getUser.mockRejectedValueOnce(
        Object.assign(new Error('not found'), { code: 'auth/user-not-found' }),
      );

      await request(app.getHttpServer())
        .post('/api/admin/users')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send({ uid: 'missing-uid' })
        .expect(404);

      expect(firebaseAdminMock.__mock.setCustomUserClaims).not.toHaveBeenCalled();
    });

    it('devuelve 401 sin header Authorization', async () => {
      await request(app.getHttpServer())
        .post('/api/admin/users')
        .set('Content-Type', 'application/json')
        .send({ uid: 'target-uid' })
        .expect(401);
      expect(verifyIdToken).not.toHaveBeenCalled();
    });
  });

  describe('rutas admin de profiles (api/admin)', () => {
    it('GET /api/admin/user-profiles → GET /admin/user-profiles con query + identidad + Authorization de Cloud Run', async () => {
      asUser('u1', ROLE.ADMIN);

      await request(app.getHttpServer())
        .get('/api/admin/user-profiles?page=1&pageSize=20')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'GET',
        url: '/admin/user-profiles?page=1&pageSize=20',
        userId: 'u1',
        userRole: ROLE.ADMIN,
      });
    });

    it('GET /api/admin/user-profiles → reenvía name y email al upstream', async () => {
      asUser('u1', ROLE.ADMIN);

      await request(app.getHttpServer())
        .get('/api/admin/user-profiles?page=1&pageSize=10&name=Ana&email=a%40b.com')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received).toHaveLength(1);
      expect(received[0].method).toBe('GET');
      expect(received[0].url).toContain('page=1');
      expect(received[0].url).toContain('pageSize=10');
      expect(received[0].url).toContain('name=Ana');
      expect(received[0].url).toContain('email=a%40b.com');
    });

    it('GET /api/admin/user-profiles responde 403 a un customer y no llega al upstream', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .get('/api/admin/user-profiles?page=1&pageSize=20')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);

      expect(received).toHaveLength(0);
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });

    it('POST /api/admin/user-profiles/:id/block → upstream POST .../block, 204', async () => {
      asUser('u1', ROLE.ADMIN);

      await request(app.getHttpServer())
        .post('/api/admin/user-profiles/42/block')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(204);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'POST',
        url: '/admin/user-profiles/42/block',
        userId: 'u1',
        userRole: ROLE.ADMIN,
      });
    });

    it('POST /api/admin/user-profiles/:id/block responde 403 a un customer y no llega al upstream', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .post('/api/admin/user-profiles/42/block')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);

      expect(received).toHaveLength(0);
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });

    it('POST /api/admin/user-profiles/:id/activate → upstream POST .../activate, 204', async () => {
      asUser('u1', ROLE.SUPERADMIN);

      await request(app.getHttpServer())
        .post('/api/admin/user-profiles/7/activate')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(204);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'POST',
        url: '/admin/user-profiles/7/activate',
        userId: 'u1',
        userRole: ROLE.ADMIN,
      });
    });

    it('POST /api/admin/user-profiles/:id/activate responde 403 a un customer y no llega al upstream', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .post('/api/admin/user-profiles/7/activate')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);

      expect(received).toHaveLength(0);
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });

    it('GET /api/admin/metrics/users → GET /metrics/users con query e identidad admin', async () => {
      asUser('u1', ROLE.ADMIN);

      const q =
        'startDate=2026-01-01T00:00:00.000Z&endDate=2026-01-31T00:00:00.000Z&interval=daily';
      const res = await request(app.getHttpServer())
        .get(`/api/admin/metrics/users?${q}`)
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(res.body).toEqual({
        total_users_overall: 10,
        total_users_by_interval: { '2026-01-01': 3 },
      });
      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'GET',
        userId: 'u1',
        userRole: ROLE.ADMIN,
      });
      expect(received[0].url).toMatch(/^\/metrics\/users\?/);
      expect(received[0].url).toContain('interval=daily');
    });

    it('GET /api/admin/metrics/users responde 403 a un customer y no llega al upstream', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);

      const q =
        'startDate=2026-01-01T00:00:00.000Z&endDate=2026-01-31T00:00:00.000Z&interval=daily';
      await request(app.getHttpServer())
        .get(`/api/admin/metrics/users?${q}`)
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);

      expect(received).toHaveLength(0);
      expect(firebaseAdminMock.__mock.revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });
  });
});
