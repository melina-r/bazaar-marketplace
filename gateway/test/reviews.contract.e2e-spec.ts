jest.mock('../src/auth/firebase/firebase-admin', () => ({
  getFirebaseAuth: () => ({}),
}));

import { HttpModule } from '@nestjs/axios';
import { ExecutionContext, INestApplication } from '@nestjs/common';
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
import type { RequestWithProfile } from '../src/profiles/request-with-profile';
import { ReviewsModule } from '../src/reviews/reviews.module';

const PROFILE_ID = 42;

const REVIEW_FIXTURE = {
  id: 1,
  orderId: 'order-1',
  productId: 'prod-1',
  buyerProfileId: '42',
  score: 5,
  comment: 'Great product',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const RATING_FIXTURE = {
  data: { averageScore: 4.5, totalReviews: 10 },
};

const LIST_FIXTURE = {
  data: [REVIEW_FIXTURE],
  pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1, hasMore: false },
};

const SELLER_REVIEW_FIXTURE = {
  id: 1,
  orderId: 'order-1',
  sellerId: 'seller-1',
  buyerProfileId: '42',
  score: 5,
  comment: 'Great seller',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const SELLER_LIST_FIXTURE = {
  data: [SELLER_REVIEW_FIXTURE],
  pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1, hasMore: false },
};

const PRODUCT_BY_ORDER_FIXTURE = { data: [REVIEW_FIXTURE] };

const SELLER_BY_ORDER_FIXTURE = { data: [SELLER_REVIEW_FIXTURE] };

describe('bazaar-gateway → bazaar-reviews (e2e contrato mínimo)', () => {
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
    contentType?: string;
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
        const contentType = req.headers['content-type'];
        const isJson = contentType?.includes('application/json') ?? false;
        const body = raw && isJson ? (JSON.parse(raw) as unknown) : undefined;
        received.push({
          method: req.method ?? '',
          url: req.url ?? '',
          auth,
          userId,
          profileId,
          role,
          contentType,
          body,
        });

        const isCreate = req.method === 'POST' && req.url === '/product-reviews';
        const isProductByOrder =
          req.method === 'GET' && /^\/product-reviews\/by-order\/[^/?]+$/.test(req.url ?? '');
        const isRating =
          req.method === 'GET' && /^\/product-reviews\/[^/]+\/rating$/.test(req.url ?? '');
        const isList =
          req.method === 'GET' && /^\/product-reviews\/[^/?]+(\?.*)?$/.test(req.url ?? '');

        const isSellerCreate = req.method === 'POST' && req.url === '/seller-reviews';
        const isSellerByOrder =
          req.method === 'GET' && /^\/seller-reviews\/by-order\/[^/?]+$/.test(req.url ?? '');
        const isSellerRating =
          req.method === 'GET' && /^\/seller-reviews\/[^/]+\/rating$/.test(req.url ?? '');
        const isSellerList =
          req.method === 'GET' && /^\/seller-reviews\/[^/?]+(\?.*)?$/.test(req.url ?? '');

        if (isCreate) {
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: REVIEW_FIXTURE }));
          return;
        }

        if (isProductByOrder) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(PRODUCT_BY_ORDER_FIXTURE));
          return;
        }

        if (isRating) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(RATING_FIXTURE));
          return;
        }

        if (isList) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(LIST_FIXTURE));
          return;
        }

        if (isSellerCreate) {
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: SELLER_REVIEW_FIXTURE }));
          return;
        }

        if (isSellerByOrder) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(SELLER_BY_ORDER_FIXTURE));
          return;
        }

        if (isSellerRating) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(RATING_FIXTURE));
          return;
        }

        if (isSellerList) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(SELLER_LIST_FIXTURE));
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
              REVIEWS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: 'http://127.0.0.1:9',
            }),
          ],
        }),
        AuthModule,
        ReviewsModule,
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({ verifyIdToken })
      .overrideProvider(GcpIdTokenService)
      .useValue({ getAuthorizationHeader: jest.fn().mockResolvedValue('Bearer e2e-id-token') })
      .overrideGuard(ProfileResolverGuard)
      .useValue({
        canActivate: (ctx: ExecutionContext): boolean => {
          const req = ctx.switchToHttp().getRequest<RequestWithProfile>();
          req.profileId = PROFILE_ID;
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

  // --- Public endpoints (no auth required) ---

  it('GET /api/product-reviews/:product_id → GET /product-reviews/:product_id sin auth de Firebase', async () => {
    const res = await request(app.getHttpServer()).get('/api/product-reviews/prod-1').expect(200);

    expect(res.body).toEqual(LIST_FIXTURE);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/product-reviews/prod-1?page=1&pageSize=20',
      auth: 'Bearer e2e-id-token',
    });
  });

  it('GET /api/product-reviews/:product_id con paginación → forwardea query params', async () => {
    await request(app.getHttpServer())
      .get('/api/product-reviews/prod-1?page=2&pageSize=5')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0].url).toBe('/product-reviews/prod-1?page=2&pageSize=5');
  });

  it('GET /api/product-reviews/:product_id/rating → GET /product-reviews/:product_id/rating sin auth de Firebase', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/product-reviews/prod-1/rating')
      .expect(200);

    expect(res.body).toEqual(RATING_FIXTURE);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/product-reviews/prod-1/rating',
      auth: 'Bearer e2e-id-token',
    });
  });

  // --- Authenticated endpoint (customer only) ---

  it('POST /api/product-reviews → POST /product-reviews con identity headers', async () => {
    const body = {
      orderId: 'order-1',
      productId: 'prod-1',
      score: 5,
      comment: 'Great product',
    };

    const res = await request(app.getHttpServer())
      .post('/api/product-reviews')
      .set('Authorization', 'Bearer firebase-token')
      .send(body)
      .expect(201);

    expect(res.body).toEqual({ data: REVIEW_FIXTURE });
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/product-reviews',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].body).toEqual(body);
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('POST /api/product-reviews → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer())
      .post('/api/product-reviews')
      .send({ orderId: 'o1', productId: 'p1', score: 3 })
      .expect(401);

    expect(received).toHaveLength(0);
  });

  it('POST /api/product-reviews → permite a un ADMIN crear una review', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    await request(app.getHttpServer())
      .post('/api/product-reviews')
      .set('Authorization', 'Bearer firebase-token')
      .send({ orderId: 'order-1', productId: 'prod-1', score: 5, comment: 'Great product' })
      .expect(201);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ method: 'POST', url: '/product-reviews' });
  });

  it('POST /api/product-reviews → 403 a un superadmin y no llega al upstream', async () => {
    asUser('super-uid', ROLE.SUPERADMIN);

    await request(app.getHttpServer())
      .post('/api/product-reviews')
      .set('Authorization', 'Bearer firebase-token')
      .send({ orderId: 'order-1', productId: 'prod-1', score: 5, comment: 'Great product' })
      .expect(403);

    expect(received).toHaveLength(0);
  });

  it('GET /api/product-reviews/by-order/:order_id → GET /product-reviews/by-order/:order_id con identity headers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/product-reviews/by-order/order-1')
      .set('Authorization', 'Bearer firebase-token')
      .expect(200);

    expect(res.body).toEqual(PRODUCT_BY_ORDER_FIXTURE);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/product-reviews/by-order/order-1',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('GET /api/product-reviews/by-order/:order_id → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer())
      .get('/api/product-reviews/by-order/order-1')
      .expect(401);

    expect(received).toHaveLength(0);
  });

  // --- Seller reviews: public endpoints (no auth required) ---

  it('GET /api/seller-reviews/:seller_id → GET /seller-reviews/:seller_id sin auth de Firebase', async () => {
    const res = await request(app.getHttpServer()).get('/api/seller-reviews/seller-1').expect(200);

    expect(res.body).toEqual(SELLER_LIST_FIXTURE);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/seller-reviews/seller-1?page=1&pageSize=20',
      auth: 'Bearer e2e-id-token',
    });
  });

  it('GET /api/seller-reviews/:seller_id con paginación → forwardea query params', async () => {
    await request(app.getHttpServer())
      .get('/api/seller-reviews/seller-1?page=2&pageSize=5')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0].url).toBe('/seller-reviews/seller-1?page=2&pageSize=5');
  });

  it('GET /api/seller-reviews/:seller_id/rating → GET /seller-reviews/:seller_id/rating sin auth de Firebase', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/seller-reviews/seller-1/rating')
      .expect(200);

    expect(res.body).toEqual(RATING_FIXTURE);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/seller-reviews/seller-1/rating',
      auth: 'Bearer e2e-id-token',
    });
  });

  // --- Seller reviews: authenticated endpoint (customer only) ---

  it('POST /api/seller-reviews → POST /seller-reviews con identity headers', async () => {
    const body = {
      orderId: 'order-1',
      sellerId: 'seller-1',
      score: 5,
      comment: 'Great seller',
    };

    const res = await request(app.getHttpServer())
      .post('/api/seller-reviews')
      .set('Authorization', 'Bearer firebase-token')
      .send(body)
      .expect(201);

    expect(res.body).toEqual({ data: SELLER_REVIEW_FIXTURE });
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/seller-reviews',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].body).toEqual(body);
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('POST /api/seller-reviews → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer())
      .post('/api/seller-reviews')
      .send({ orderId: 'o1', sellerId: 's1', score: 3 })
      .expect(401);

    expect(received).toHaveLength(0);
  });

  it('GET /api/seller-reviews/by-order/:order_id → GET /seller-reviews/by-order/:order_id con identity headers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/seller-reviews/by-order/order-1')
      .set('Authorization', 'Bearer firebase-token')
      .expect(200);

    expect(res.body).toEqual(SELLER_BY_ORDER_FIXTURE);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/seller-reviews/by-order/order-1',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('GET /api/seller-reviews/by-order/:order_id → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer())
      .get('/api/seller-reviews/by-order/order-1')
      .expect(401);

    expect(received).toHaveLength(0);
  });
});
