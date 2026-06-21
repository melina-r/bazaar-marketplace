const revokeRefreshTokens = jest.fn();
jest.mock('../src/auth/firebase/firebase-admin', () => ({
  getFirebaseAuth: () => ({ revokeRefreshTokens }),
}));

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
import { OrdersModule } from '../src/orders/orders.module';
import { ProfileResolverGuard } from '../src/profiles/profile-resolver.guard';

const PROFILE_ID = 42;

const OK = { ok: true };

describe('bazaar-gateway → bazaar-orders (e2e contrato mínimo)', () => {
  let app: INestApplication;
  let server: Server;
  let upstreamBase: string;
  const verifyIdToken = jest.fn();

  const received: Array<{
    method: string;
    url: string;
    auth?: string;
    userId?: string;
    profileId?: string;
    role?: string;
    body?: unknown;
  }> = [];

  function asUser(uid: string, role?: Role) {
    verifyIdToken.mockResolvedValueOnce({ uid, email: `${uid}@e.com`, role });
  }

  beforeAll(async () => {
    server = createServer((req, res) => {
      let raw = '';
      req.on('data', (c) => (raw += String(c)));
      req.on('end', () => {
        received.push({
          method: req.method ?? '',
          url: req.url ?? '',
          auth: req.headers.authorization,
          userId: req.headers['x-user-id'] as string | undefined,
          profileId: req.headers['x-user-profile-id'] as string | undefined,
          role: req.headers['x-user-role'] as string | undefined,
          body: raw ? (JSON.parse(raw) as unknown) : undefined,
        });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(OK));
      });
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
              ORDERS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: 'http://127.0.0.1:9',
              PRODUCTS_UPSTREAM_URL: 'http://127.0.0.1:9',
            }),
          ],
        }),
        AuthModule,
        OrdersModule,
        AdminModule,
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({ verifyIdToken })
      .overrideProvider(GcpIdTokenService)
      .useValue({ getAuthorizationHeader: jest.fn().mockResolvedValue('Bearer e2e-id-token') })
      .overrideGuard(ProfileResolverGuard)
      .useValue({
        canActivate: (ctx: any) => {
          ctx.switchToHttp().getRequest().profileId = PROFILE_ID;
          return true;
        },
      })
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
    received.length = 0;
    jest.clearAllMocks();
  });

  describe('rutas de comprador (api/orders)', () => {
    it('POST /api/orders/checkout → POST /orders/checkout con identidad y body forwardeados', async () => {
      asUser('u1', ROLE.CUSTOMER);
      const body = { shippingAddress: 'calle 1', successUrl: 'ok', cancelUrl: 'no' };

      await request(app.getHttpServer())
        .post('/api/orders/checkout')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send(body)
        .expect(201);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'POST',
        url: '/orders/checkout',
        auth: 'Bearer e2e-id-token',
        userId: 'u1',
        profileId: String(PROFILE_ID),
        role: 'customer',
        body,
      });
      expect(received[0].auth).not.toBe('Bearer firebase-user-token');
    });

    it('POST /api/orders/:order_id/checkout → POST /orders/:order_id/checkout con identidad y body forwardeados', async () => {
      asUser('u1', ROLE.CUSTOMER);
      const body = { successUrl: 'ok', cancelUrl: 'no' };

      await request(app.getHttpServer())
        .post('/api/orders/7/checkout')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send(body)
        .expect(201);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'POST',
        url: '/orders/7/checkout',
        auth: 'Bearer e2e-id-token',
        userId: 'u1',
        profileId: String(PROFILE_ID),
        role: 'customer',
        body,
      });
      expect(received[0].auth).not.toBe('Bearer firebase-user-token');
    });

    it('GET /api/orders/me → GET /orders/me con el query string forwardeado', async () => {
      asUser('u1', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .get('/api/orders/me?page=2&pageSize=10&status=PAID')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'GET',
        url: '/orders/me?page=2&pageSize=10&status=PAID',
        userId: 'u1',
        profileId: String(PROFILE_ID),
        role: 'customer',
      });
    });

    it('GET /api/orders/:id → GET /orders/:id', async () => {
      asUser('u1', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .get('/api/orders/7')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received[0]).toMatchObject({ method: 'GET', url: '/orders/7' });
    });

    it('GET /api/orders/me retorna 401 sin Firebase token', async () => {
      await request(app.getHttpServer()).get('/api/orders/me').expect(401);
      expect(received).toHaveLength(0);
    });
  });

  describe('rutas de fulfillment (api/fulfillments)', () => {
    it('GET /api/fulfillments/me → GET /sales/me con paginacion y filtros forwardeados', async () => {
      asUser('u1', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .get('/api/fulfillments/me?page=3&pageSize=25&status=PREPARING')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'GET',
        url: '/sales/me?page=3&pageSize=25&status=PREPARING',
        userId: 'u1',
        profileId: String(PROFILE_ID),
        role: 'customer',
      });
    });

    it('PUT /api/fulfillments/:id/prepare → PUT /fulfillments/:id/prepare sin body', async () => {
      asUser('u1', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .put('/api/fulfillments/3/prepare')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received[0]).toMatchObject({
        method: 'PUT',
        url: '/fulfillments/3/prepare',
        userId: 'u1',
        role: 'customer',
      });
      expect(received[0].body).toBeUndefined();
    });

    it('PUT /api/fulfillments/:id/ship → PUT /fulfillments/:id/ship con tracking forwardeado', async () => {
      asUser('u1', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .put('/api/fulfillments/3/ship')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send({ trackingCode: 'ABC123' })
        .expect(200);

      expect(received[0]).toMatchObject({
        method: 'PUT',
        url: '/fulfillments/3/ship',
        body: { trackingCode: 'ABC123' },
      });
    });
  });
});

describe('bazaar-gateway → bazaar-orders admin (e2e contrato RolesGuard)', () => {
  let app: INestApplication;
  let server: Server;
  let profilesServer: Server;
  let upstreamBase: string;
  const verifyIdToken = jest.fn();
  const ADMIN_REAL_PROFILE_ID = 88;

  const received: Array<{
    method: string;
    url: string;
    userId?: string;
    profileId?: string;
    role?: string;
  }> = [];
  const profilesReceived: Array<{ method: string; url: string }> = [];

  function asUser(uid: string, role?: Role) {
    verifyIdToken.mockResolvedValueOnce({ uid, email: `${uid}@e.com`, role });
  }

  beforeAll(async () => {
    profilesServer = createServer((req, res) => {
      profilesReceived.push({ method: req.method ?? '', url: req.url ?? '' });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          data: {
            id: ADMIN_REAL_PROFILE_ID,
            userId: 'admin-uid',
            username: 'admin',
            email: 'admin-uid@e.com',
            firstName: 'f',
            lastName: 'l',
            imageUri: 'img',
            dni: 'dni',
            location: 'loc',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            isBlocked: false,
          },
        }),
      );
    });
    await new Promise<void>((resolve) => profilesServer.listen(0, '127.0.0.1', resolve));
    const profilesBase = `http://127.0.0.1:${(profilesServer.address() as AddressInfo).port}`;

    server = createServer((req, res) => {
      received.push({
        method: req.method ?? '',
        url: req.url ?? '',
        userId: req.headers['x-user-id'] as string | undefined,
        profileId: req.headers['x-user-profile-id'] as string | undefined,
        role: req.headers['x-user-role'] as string | undefined,
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(OK));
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
              ORDERS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: profilesBase,
              PRODUCTS_UPSTREAM_URL: 'http://127.0.0.1:9',
            }),
          ],
        }),
        AuthModule,
        OrdersModule,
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
    await Promise.all([
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      ),
      new Promise<void>((resolve, reject) =>
        profilesServer.close((err) => (err ? reject(err) : resolve())),
      ),
    ]);
  });

  beforeEach(() => {
    received.length = 0;
    profilesReceived.length = 0;
    jest.clearAllMocks();
  });

  it('GET /api/admin/orders → GET /admin/orders con rol admin y profileId real resuelto', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    await request(app.getHttpServer())
      .get('/api/admin/orders?status=SHIPPED')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/admin/orders?status=SHIPPED',
      userId: 'admin-uid',
      profileId: String(ADMIN_REAL_PROFILE_ID),
      role: 'admin',
    });
  });

  it('GET /api/admin/orders usa profileId sintético 0 cuando el rol es superadmin, sin llamar a bazaar-profiles', async () => {
    asUser('super-uid', ROLE.SUPERADMIN);

    await request(app.getHttpServer())
      .get('/api/admin/orders')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      userId: 'super-uid',
      profileId: '0',
      role: 'admin',
    });
    expect(profilesReceived).toHaveLength(0);
  });

  it('GET /api/admin/orders responde 403 a un customer y no llega al upstream', async () => {
    asUser('customer-uid', ROLE.CUSTOMER);

    await request(app.getHttpServer())
      .get('/api/admin/orders')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(403);

    expect(received).toHaveLength(0);
    expect(revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
  });

  it('GET /api/admin/orders?orderId=... → reenvía el filtro orderId al upstream', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    await request(app.getHttpServer())
      .get('/api/admin/orders?orderId=42')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/admin/orders?orderId=42',
      userId: 'admin-uid',
      profileId: String(ADMIN_REAL_PROFILE_ID),
      role: 'admin',
    });
  });

  it('GET /api/admin/orders/:order_id → GET /admin/orders/:id con rol admin y profileId real resuelto', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    await request(app.getHttpServer())
      .get('/api/admin/orders/7')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/admin/orders/7',
      userId: 'admin-uid',
      profileId: String(ADMIN_REAL_PROFILE_ID),
      role: 'admin',
    });
  });

  it('GET /api/admin/orders/:order_id/history → GET /admin/orders/:id/history con rol admin', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    await request(app.getHttpServer())
      .get('/api/admin/orders/7/history')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/admin/orders/7/history',
      userId: 'admin-uid',
      profileId: String(ADMIN_REAL_PROFILE_ID),
      role: 'admin',
    });
  });

  it('GET /api/admin/metrics/orders → GET /metrics/orders con query e identidad admin', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    const q = 'startDate=2026-01-01T00:00:00.000Z&endDate=2026-01-31T00:00:00.000Z&interval=daily';
    await request(app.getHttpServer())
      .get(`/api/admin/metrics/orders?${q}`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      userId: 'admin-uid',
      profileId: String(ADMIN_REAL_PROFILE_ID),
      role: 'admin',
    });
    expect(received[0].url).toMatch(/^\/metrics\/orders\?/);
    expect(received[0].url).toContain('interval=daily');
  });

  it('GET /api/admin/metrics/orders responde 403 a un customer y no llega al upstream', async () => {
    asUser('customer-uid', ROLE.CUSTOMER);

    const q = 'startDate=2026-01-01T00:00:00.000Z&endDate=2026-01-31T00:00:00.000Z&interval=daily';
    await request(app.getHttpServer())
      .get(`/api/admin/metrics/orders?${q}`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(403);

    expect(received).toHaveLength(0);
    expect(revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
  });

  it('GET /api/admin/metrics/top-products → GET /metrics/top-products con query e identidad admin', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    const q =
      'startDate=2026-01-01T00:00:00.000Z&endDate=2026-01-31T00:00:00.000Z&page=2&pageSize=10';
    await request(app.getHttpServer())
      .get(`/api/admin/metrics/top-products?${q}`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      userId: 'admin-uid',
      profileId: String(ADMIN_REAL_PROFILE_ID),
      role: 'admin',
    });
    expect(received[0].url).toMatch(/^\/metrics\/top-products\?/);
    expect(received[0].url).toContain('page=2');
    expect(received[0].url).toContain('pageSize=10');
  });

  it('GET /api/admin/metrics/top-products responde 403 a un customer y no llega al upstream', async () => {
    asUser('customer-uid', ROLE.CUSTOMER);

    const q = 'startDate=2026-01-01T00:00:00.000Z&endDate=2026-01-31T00:00:00.000Z';
    await request(app.getHttpServer())
      .get(`/api/admin/metrics/top-products?${q}`)
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(403);

    expect(received).toHaveLength(0);
    expect(revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
  });
});
