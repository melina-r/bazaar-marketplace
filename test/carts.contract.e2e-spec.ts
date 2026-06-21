jest.mock('../src/auth/firebase/firebase-admin', () => ({
  getFirebaseAuth: () => ({}),
}));

import { HttpModule } from '@nestjs/axios';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import request from 'supertest';
import { AuthModule } from '../src/auth/auth.module';
import { ROLE, type Role } from '../src/auth/roles';
import { TOKEN_VERIFIER } from '../src/auth/token-verifier.interface';
import { GcpIdTokenService } from '../src/gcp/gcp-id-token.service';
import { HttpExceptionFilter } from '../src/http-exception/http-exception.filter';
import { ProfileResolverGuard } from '../src/profiles/profile-resolver.guard';
import { CartsModule } from '../src/carts/carts.module';

const PROFILE_ID = 42;

const CART_FIXTURE = {
  data: [
    {
      id: '1',
      userProfileId: String(PROFILE_ID),
      productId: '123',
      sellerId: 'seller-1',
      quantity: 2,
      title: 'Test product',
      unitPrice: 9.99,
      imageUris: ['http://img.com/1.jpg'],
      stock: 5,
      status: 'active',
      lineTotal: 19.98,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  total: 19.98,
};

describe('bazaar-gateway → bazaar-carts (e2e contrato mínimo)', () => {
  let app: INestApplication;
  let server: Server;
  let upstreamBase: string;
  const verifyIdToken = jest.fn();

  function asUser(uid: string, role?: Role) {
    verifyIdToken.mockResolvedValueOnce({ uid, email: `${uid}@e.com`, role });
  }

  const received: Array<{
    method: string;
    url: string;
    auth?: string;
    userId?: string;
    profileId?: string;
    role?: string;
    body?: unknown;
  }> = [];

  beforeAll(async () => {
    server = createServer((req, res) => {
      let raw = '';
      req.on('data', (c) => (raw += String(c)));
      req.on('end', () => {
        const auth = req.headers.authorization;
        const userId = req.headers['x-user-id'] as string | undefined;
        const profileId = req.headers['x-user-profile-id'] as string | undefined;
        const role = req.headers['x-user-role'] as string | undefined;
        const body = raw ? (JSON.parse(raw) as unknown) : undefined;

        received.push({
          method: req.method ?? '',
          url: req.url ?? '',
          auth,
          userId,
          profileId,
          role,
          body,
        });

        const isGetMe = req.method === 'GET' && req.url === '/carts/me';
        const isClear = req.method === 'DELETE' && req.url === '/carts/me';
        const isAdd = req.method === 'POST' && req.url === '/carts/me/items';
        const isUpdate = req.method === 'PUT' && /^\/carts\/me\/items\/.+/.test(req.url ?? '');
        const isRemove = req.method === 'DELETE' && /^\/carts\/me\/items\/.+/.test(req.url ?? '');

        if (isGetMe || isClear || isAdd || isUpdate || isRemove) {
          res.writeHead(isAdd ? 201 : 200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(CART_FIXTURE));
          return;
        }

        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ detail: 'not found' }));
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
              CARTS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: 'http://127.0.0.1:9',
            }),
          ],
        }),
        AuthModule,
        CartsModule,
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({ verifyIdToken })
      .overrideProvider(GcpIdTokenService)
      .useValue({
        getAuthorizationHeader: jest.fn().mockResolvedValue('Bearer e2e-id-token'),
      })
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
    verifyIdToken.mockResolvedValue({ uid: 'u1', email: 'e@e.com', role: ROLE.CUSTOMER });
  });

  it('GET /api/carts/me → GET /carts/me con Authorization de Cloud Run', async () => {
    await request(app.getHttpServer())
      .get('/api/carts/me')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200)
      .expect(CART_FIXTURE);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/carts/me',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('DELETE /api/carts/me → DELETE /carts/me con Authorization de Cloud Run', async () => {
    await request(app.getHttpServer())
      .delete('/api/carts/me')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200)
      .expect(CART_FIXTURE);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'DELETE',
      url: '/carts/me',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('POST /api/carts/me/items → POST /carts/me/items con Authorization y body forwardeado', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/carts/me/items')
      .set('Authorization', 'Bearer firebase-user-token')
      .set('Content-Type', 'application/json')
      .send({ productId: '123', quantity: 2 });

    expect(res.status).toBe(201);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/carts/me/items',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
      body: { productId: '123', quantity: 2 },
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('POST /api/carts/me/items → quantity es opcional (default upstream)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/carts/me/items')
      .set('Authorization', 'Bearer firebase-user-token')
      .set('Content-Type', 'application/json')
      .send({ productId: '123' });

    expect(res.status).toBe(201);
    expect(received).toHaveLength(1);
    expect(received[0].body).toEqual({ productId: '123' });
  });

  it('PUT /api/carts/me/items/:product_id → PUT /carts/me/items/:product_id con Authorization y body forwardeado', async () => {
    const res = await request(app.getHttpServer())
      .put('/api/carts/me/items/123')
      .set('Authorization', 'Bearer firebase-user-token')
      .set('Content-Type', 'application/json')
      .send({ quantity: 5 });

    expect(res.status).toBe(200);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'PUT',
      url: '/carts/me/items/123',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
      body: { quantity: 5 },
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('DELETE /api/carts/me/items/:product_id → DELETE /carts/me/items/:product_id con Authorization', async () => {
    const res = await request(app.getHttpServer())
      .delete('/api/carts/me/items/123')
      .set('Authorization', 'Bearer firebase-user-token');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(CART_FIXTURE);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'DELETE',
      url: '/carts/me/items/123',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('GET /api/carts/me retorna 401 sin Firebase token', async () => {
    await request(app.getHttpServer()).get('/api/carts/me').expect(401);

    expect(received).toHaveLength(0);
  });

  it('permite a un ADMIN operar su propio carrito (GET /api/carts/me)', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    await request(app.getHttpServer())
      .get('/api/carts/me')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ method: 'GET', url: '/carts/me', userId: 'admin-uid' });
  });

  it('GET /api/carts/me responde 403 a un superadmin y no llega al upstream', async () => {
    asUser('super-uid', ROLE.SUPERADMIN);

    await request(app.getHttpServer())
      .get('/api/carts/me')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(403);

    expect(received).toHaveLength(0);
  });
});
