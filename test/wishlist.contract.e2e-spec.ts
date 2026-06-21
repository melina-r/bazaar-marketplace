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
import { WishlistsModule } from '../src/wishlists/wishlists.module';

const PROFILE_ID = 42;

const WISHLIST_FIXTURE = {
  data: [
    {
      id: 1,
      userId: 'u1',
      productId: '123',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
};

const WISHLIST_ITEMS_ENRICHED_FIXTURE = {
  data: [
    {
      id: '1',
      productId: '123',
      title: 'Test product',
      unitPrice: 9.99,
      imageUris: ['http://img.com/1.jpg'],
      stock: 5,
      status: 'active',
    },
  ],
};

describe('bazaar-gateway → bazaar-wishlists (e2e contrato mínimo)', () => {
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

        const isGetMe = req.method === 'GET' && req.url === '/wishlists/me';
        const isGetItems = req.method === 'GET' && req.url === '/wishlists/me/items';
        const isAdd = req.method === 'POST' && req.url === '/wishlists/me/items';
        const isRemove =
          req.method === 'DELETE' && /^\/wishlists\/me\/items\/.+/.test(req.url ?? '');

        if (isGetMe) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(WISHLIST_FIXTURE));
          return;
        }

        if (isGetItems) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(WISHLIST_ITEMS_ENRICHED_FIXTURE));
          return;
        }

        if (isAdd) {
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(WISHLIST_FIXTURE));
          return;
        }

        if (isRemove) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(WISHLIST_FIXTURE));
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
              WISHLISTS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: 'http://127.0.0.1:9',
            }),
          ],
        }),
        AuthModule,
        WishlistsModule,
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

  it('GET /api/wishlists/me → GET /wishlists/me con Authorization de Cloud Run', async () => {
    await request(app.getHttpServer())
      .get('/api/wishlists/me')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200)
      .expect(WISHLIST_FIXTURE);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/wishlists/me',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('GET /api/wishlists/me/items → GET /wishlists/me/items con Authorization de Cloud Run', async () => {
    received.length = 0;

    await request(app.getHttpServer())
      .get('/api/wishlists/me/items')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200)
      .expect(WISHLIST_ITEMS_ENRICHED_FIXTURE);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/wishlists/me/items',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('POST /api/wishlists/me/items → POST /wishlists/me/items con Authorization y body forwardeado', async () => {
    received.length = 0;

    const res = await request(app.getHttpServer())
      .post('/api/wishlists/me/items')
      .set('Authorization', 'Bearer firebase-user-token')
      .set('Content-Type', 'application/json')
      .send({ productId: '123' });

    expect(res.status).toBe(201);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/wishlists/me/items',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
      body: { productId: '123' },
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('DELETE /api/wishlists/me/items/:product_id → DELETE /wishlists/me/items/:product_id con Authorization', async () => {
    received.length = 0;

    const res = await request(app.getHttpServer())
      .delete('/api/wishlists/me/items/123')
      .set('Authorization', 'Bearer firebase-user-token');

    if (res.status !== 200) console.error('DELETE error:', res.status, res.body);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(WISHLIST_FIXTURE);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'DELETE',
      url: '/wishlists/me/items/123',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('GET /api/wishlists/me retorna 401 sin Firebase token', async () => {
    received.length = 0;

    await request(app.getHttpServer()).get('/api/wishlists/me').expect(401);

    expect(received).toHaveLength(0);
  });

  it('permite a un ADMIN operar su propia wishlist (GET /api/wishlists/me)', async () => {
    received.length = 0;
    asUser('admin-uid', ROLE.ADMIN);

    await request(app.getHttpServer())
      .get('/api/wishlists/me')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ method: 'GET', url: '/wishlists/me', userId: 'admin-uid' });
  });

  it('GET /api/wishlists/me responde 403 a un superadmin y no llega al upstream', async () => {
    received.length = 0;
    asUser('super-uid', ROLE.SUPERADMIN);

    await request(app.getHttpServer())
      .get('/api/wishlists/me')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(403);

    expect(received).toHaveLength(0);
  });
});
