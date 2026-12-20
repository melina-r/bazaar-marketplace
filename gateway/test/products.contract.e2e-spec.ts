const revokeRefreshTokens = jest.fn();
jest.mock('../src/auth/firebase/firebase-admin', () => ({
  getFirebaseAuth: () => ({ revokeRefreshTokens }),
}));

import { HttpModule } from '@nestjs/axios';
import { ExecutionContext, INestApplication } from '@nestjs/common';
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
import { ProfileResolverGuard } from '../src/profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../src/profiles/request-with-profile';
import { ProductsModule } from '../src/products/products.module';

const PROFILE_ID = 42;

const PRODUCT_FIXTURE = {
  id: 1,
  sellerId: 'u1',
  category: 'electronics',
  title: 'Test Product',
  description: 'A test product',
  imageUris: ['http://img.com/1.jpg'],
  unitPrice: 99.99,
  stock: 10,
  status: 'active',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('bazaar-gateway → bazaar-products (e2e contrato mínimo)', () => {
  let app: INestApplication;
  let server: Server;
  let upstreamBase: string;
  const received: Array<{
    method: string;
    url: string;
    auth?: string;
    userId?: string;
    profileId?: string;
    role?: string;
    contentType?: string;
    body?: unknown;
    rawBody?: string;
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
          rawBody: raw || undefined,
        });

        const isGetMe = req.method === 'GET' && req.url === '/products/me';
        const isGet = req.method === 'GET' && /^\/products\/\d+$/.test(req.url ?? '');
        const isCreate = req.method === 'POST' && req.url === '/products';
        const isUpdate = req.method === 'PUT' && /^\/products\/\d+$/.test(req.url ?? '');

        if (isGetMe) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: [PRODUCT_FIXTURE] }));
          return;
        }

        if (isGet) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: PRODUCT_FIXTURE }));
          return;
        }

        if (isCreate) {
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: PRODUCT_FIXTURE }));
          return;
        }

        if (isUpdate) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: PRODUCT_FIXTURE }));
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
              PRODUCTS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: 'http://127.0.0.1:9',
            }),
          ],
        }),
        AuthModule,
        ProductsModule,
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({
        verifyIdToken: jest
          .fn()
          .mockResolvedValue({ uid: 'u1', email: 'e@e.com', role: 'customer' }),
      })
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
  });

  it('GET /api/products/:id → GET /products/:id con Authorization de Cloud Run e identidad anónima hacia upstream', async () => {
    await request(app.getHttpServer()).get('/api/products/1').expect(200).expect(PRODUCT_FIXTURE);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/products/1',
      auth: 'Bearer e2e-id-token',
      userId: 'anonymous',
      profileId: '0',
      role: 'customer',
    });
  });

  it('GET /api/products/:id → no requiere token de Firebase', async () => {
    await request(app.getHttpServer()).get('/api/products/1').expect(200);
    expect(received[0]).toMatchObject({
      userId: 'anonymous',
      profileId: '0',
      role: 'customer',
    });
  });

  it('POST /api/products → POST /products multipart con identity headers y campos forwardeados', async () => {
    await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', 'Bearer firebase-token')
      .field('category', 'electronics')
      .field('title', 'Test Product')
      .field('description', 'A test product')
      .field('unitPrice', '99.99')
      .field('initialStock', '10')
      .attach('images', Buffer.from('fake-png-bytes'), 'image1.png')
      .expect(201);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/products',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].contentType).toMatch(/^multipart\/form-data; boundary=/);
    expect(received[0].rawBody).toContain('name="category"');
    expect(received[0].rawBody).toContain('electronics');
    expect(received[0].rawBody).toContain('name="title"');
    expect(received[0].rawBody).toContain('Test Product');
    expect(received[0].rawBody).toContain('name="images"; filename="image1.png"');
    expect(received[0].rawBody).toContain('fake-png-bytes');
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('POST /api/products → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer())
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .send({
        category: 'electronics',
        title: 'x',
        description: 'x',
        imageUris: [],
        unitPrice: 1,
        initialStock: 1,
      })
      .expect(401);

    expect(received).toHaveLength(0);
  });

  it('PUT /api/products/:id → PUT /products/:id multipart con identity headers y campos forwardeados', async () => {
    await request(app.getHttpServer())
      .put('/api/products/1')
      .set('Authorization', 'Bearer firebase-token')
      .field('category', 'electronics')
      .field('title', 'Updated Product')
      .field('description', 'Updated description')
      .field('unitPrice', '49.99')
      .field('stock', '5')
      .field('status', 'active')
      .field('existingImageUris', 'http://img.com/2.jpg')
      .field('imageOrder', 'http://img.com/2.jpg')
      .field('imageOrder', '__new__:0')
      .attach('images', Buffer.from('fake-png-bytes'), 'image2.png')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'PUT',
      url: '/products/1',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].contentType).toMatch(/^multipart\/form-data; boundary=/);
    expect(received[0].rawBody).toContain('name="title"');
    expect(received[0].rawBody).toContain('Updated Product');
    expect(received[0].rawBody).toContain('name="existingImageUris"');
    expect(received[0].rawBody).toContain('http://img.com/2.jpg');
    expect(received[0].rawBody).toContain('name="imageOrder"');
    expect(received[0].rawBody).toContain('__new__:0');
    expect(received[0].rawBody).toContain('name="images"; filename="image2.png"');
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('PUT /api/products/:id → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer())
      .put('/api/products/1')
      .set('Content-Type', 'application/json')
      .send({
        category: 'electronics',
        title: 'x',
        description: 'x',
        imageUris: [],
        unitPrice: 1,
        stock: 1,
        status: 'active',
      })
      .expect(401);

    expect(received).toHaveLength(0);
  });

  it('GET /api/products/me → GET /products/me con identity headers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/products/me')
      .set('Authorization', 'Bearer firebase-token')
      .expect(200);

    expect(res.body).toEqual({ data: [PRODUCT_FIXTURE] });
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/products/me',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      profileId: String(PROFILE_ID),
      role: 'customer',
    });
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('GET /api/products/me → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer()).get('/api/products/me').expect(401);

    expect(received).toHaveLength(0);
  });
});

describe('bazaar-gateway → bazaar-products (e2e sin perfil)', () => {
  let app: INestApplication;
  let productsServer: Server;
  let profilesServer: Server;

  beforeAll(async () => {
    productsServer = createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: [] }));
    });
    await new Promise<void>((resolve) => productsServer.listen(0, '127.0.0.1', resolve));
    const productsBase = `http://127.0.0.1:${(productsServer.address() as AddressInfo).port}`;

    profilesServer = createServer((_req, res) => {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ detail: 'profile not found' }));
    });
    await new Promise<void>((resolve) => profilesServer.listen(0, '127.0.0.1', resolve));
    const profilesBase = `http://127.0.0.1:${(profilesServer.address() as AddressInfo).port}`;

    const moduleRef = await Test.createTestingModule({
      imports: [
        HttpModule,
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({ PRODUCTS_UPSTREAM_URL: productsBase, PROFILES_UPSTREAM_URL: profilesBase }),
          ],
        }),
        AuthModule,
        ProductsModule,
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({
        verifyIdToken: jest
          .fn()
          .mockResolvedValue({ uid: 'u1', email: 'e@e.com', role: 'customer' }),
      })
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
        productsServer.close((err) => (err ? reject(err) : resolve())),
      ),
      new Promise<void>((resolve, reject) =>
        profilesServer.close((err) => (err ? reject(err) : resolve())),
      ),
    ]);
  });

  it('GET /api/products/me → 401 cuando el usuario no tiene perfil', async () => {
    await request(app.getHttpServer())
      .get('/api/products/me')
      .set('Authorization', 'Bearer firebase-token')
      .expect(401);
  });
});

describe('bazaar-gateway → bazaar-products admin (e2e contrato RolesGuard)', () => {
  let app: INestApplication;
  let server: Server;
  let profilesServer: Server;
  let upstreamBase: string;
  const verifyIdToken = jest.fn();
  const ADMIN_REAL_PROFILE_ID = 99;
  const profilesReceived: Array<{ method: string; url: string }> = [];

  const received: Array<{
    method: string;
    url: string;
    userId?: string;
    profileId?: string;
    role?: string;
    body?: unknown;
  }> = [];

  function asUser(uid: string, role?: Role) {
    verifyIdToken.mockResolvedValueOnce({ uid, email: `${uid}@e.com`, role });
  }

  const ADMIN_PRODUCT_FIXTURE = {
    ...PRODUCT_FIXTURE,
    adminStatus: 'allowed',
  };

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
      let raw = '';
      req.on('data', (c) => (raw += String(c)));
      req.on('end', () => {
        received.push({
          method: req.method ?? '',
          url: req.url ?? '',
          userId: req.headers['x-user-id'] as string | undefined,
          profileId: req.headers['x-user-profile-id'] as string | undefined,
          role: req.headers['x-user-role'] as string | undefined,
          body: raw ? (JSON.parse(raw) as unknown) : undefined,
        });

        const isStatusHistory =
          req.method === 'GET' && /^\/admin\/products\/\d+\/status-history$/.test(req.url ?? '');
        const isGetOne = req.method === 'GET' && /^\/admin\/products\/\d+$/.test(req.url ?? '');

        if (isStatusHistory) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: [] }));
          return;
        }

        if (isGetOne || req.method === 'PUT') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ data: ADMIN_PRODUCT_FIXTURE }));
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            data: [ADMIN_PRODUCT_FIXTURE],
            pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1, hasMore: false },
          }),
        );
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
              PRODUCTS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: profilesBase,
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

  describe('rutas admin (api/admin/products) — RolesGuard', () => {
    it('GET /api/admin/products?query=foo → GET /admin/products con rol admin y profileId real resuelto', async () => {
      asUser('admin-uid', ROLE.ADMIN);

      await request(app.getHttpServer())
        .get('/api/admin/products?page=1&pageSize=10&query=foo')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'GET',
        url: '/admin/products?page=1&pageSize=10&query=foo',
        userId: 'admin-uid',
        profileId: String(ADMIN_REAL_PROFILE_ID),
        role: 'admin',
      });
    });

    it('GET /api/admin/products usa profileId sintético 0 cuando el rol es superadmin, sin llamar a bazaar-profiles', async () => {
      asUser('super-uid', ROLE.SUPERADMIN);

      await request(app.getHttpServer())
        .get('/api/admin/products')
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

    it('GET /api/admin/products responde 403 a un customer y no llega al upstream', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .get('/api/admin/products')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);

      expect(received).toHaveLength(0);
      expect(revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });

    it('GET /api/admin/products/:id → GET /admin/products/:id con rol admin', async () => {
      asUser('admin-uid', ROLE.ADMIN);

      await request(app.getHttpServer())
        .get('/api/admin/products/1')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'GET',
        url: '/admin/products/1',
        userId: 'admin-uid',
        profileId: String(ADMIN_REAL_PROFILE_ID),
        role: 'admin',
      });
    });

    it('GET /api/admin/products/:id responde 403 a un customer y no llega al upstream', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .get('/api/admin/products/1')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);

      expect(received).toHaveLength(0);
      expect(revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });

    it('PUT /api/admin/products/:id → PUT /admin/products/:id con rol admin', async () => {
      asUser('admin-uid', ROLE.ADMIN);
      const body = {
        category: 'electronics',
        title: 'Updated',
        description: 'Updated description',
        unitPrice: 49.99,
        stock: 5,
        status: 'active',
        adminStatus: 'allowed',
      };

      await request(app.getHttpServer())
        .put('/api/admin/products/1')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send(body)
        .expect(200);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'PUT',
        url: '/admin/products/1',
        userId: 'admin-uid',
        profileId: String(ADMIN_REAL_PROFILE_ID),
        role: 'admin',
        body,
      });
    });

    it('PUT /api/admin/products/:id responde 403 a un customer y no llega al upstream', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .put('/api/admin/products/1')
        .set('Authorization', 'Bearer firebase-user-token')
        .set('Content-Type', 'application/json')
        .send({
          category: 'electronics',
          title: 'x',
          description: 'x',
          unitPrice: 1,
          stock: 1,
          status: 'active',
          adminStatus: 'allowed',
        })
        .expect(403);

      expect(received).toHaveLength(0);
      expect(revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });

    it('GET /api/admin/products/:id/status-history → GET /admin/products/:id/status-history con rol admin', async () => {
      asUser('admin-uid', ROLE.ADMIN);

      await request(app.getHttpServer())
        .get('/api/admin/products/1/status-history')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(200);

      expect(received).toHaveLength(1);
      expect(received[0]).toMatchObject({
        method: 'GET',
        url: '/admin/products/1/status-history',
        userId: 'admin-uid',
        profileId: String(ADMIN_REAL_PROFILE_ID),
        role: 'admin',
      });
    });

    it('GET /api/admin/products/:id/status-history responde 403 a un customer y no llega al upstream', async () => {
      asUser('customer-uid', ROLE.CUSTOMER);

      await request(app.getHttpServer())
        .get('/api/admin/products/1/status-history')
        .set('Authorization', 'Bearer firebase-user-token')
        .expect(403);

      expect(received).toHaveLength(0);
      expect(revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
    });
  });
});

describe('bazaar-gateway → bazaar-products admin sellers (e2e contrato RolesGuard)', () => {
  let app: INestApplication;
  let server: Server;
  let profilesServer: Server;
  const verifyIdToken = jest.fn();
  const ADMIN_REAL_PROFILE_ID = 77;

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
      res.writeHead(204);
      res.end();
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const upstreamBase = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const moduleRef = await Test.createTestingModule({
      imports: [
        HttpModule,
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              PRODUCTS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: profilesBase,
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

  it('POST /api/admin/sellers/:id/block → ADMIN usa su profileId real', async () => {
    asUser('admin-uid', ROLE.ADMIN);

    await request(app.getHttpServer())
      .post('/api/admin/sellers/seller-1/block')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(204);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/internal/user-profiles/seller-1/block',
      userId: 'admin-uid',
      profileId: String(ADMIN_REAL_PROFILE_ID),
      role: 'admin',
    });
  });

  it('POST /api/admin/sellers/:id/activate → SUPERADMIN usa profileId sintético 0, sin llamar a bazaar-profiles', async () => {
    asUser('super-uid', ROLE.SUPERADMIN);

    await request(app.getHttpServer())
      .post('/api/admin/sellers/seller-1/activate')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(204);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/internal/user-profiles/seller-1/activate',
      userId: 'super-uid',
      profileId: '0',
      role: 'admin',
    });
    expect(profilesReceived).toHaveLength(0);
  });

  it('POST /api/admin/sellers/:id/block responde 403 a un customer y no llega al upstream', async () => {
    asUser('customer-uid', ROLE.CUSTOMER);

    await request(app.getHttpServer())
      .post('/api/admin/sellers/seller-1/block')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(403);

    expect(received).toHaveLength(0);
    expect(revokeRefreshTokens).toHaveBeenCalledWith('customer-uid');
  });
});

describe('GET /api/catalog — identidad opcional', () => {
  let app: INestApplication;
  let productsServer: Server;
  let profilesServer: Server;
  const verifyIdToken = jest.fn();
  const REAL_PROFILE_ID = 55;

  const productsReceived: Array<{ userId?: string; profileId?: string; role?: string }> = [];
  const profilesReceived: Array<{ method: string; url: string }> = [];
  let profilesUpstreamStatus: 200 | 404 = 200;
  let profilesUpstreamIsBlocked = false;

  beforeAll(async () => {
    profilesServer = createServer((req, res) => {
      profilesReceived.push({ method: req.method ?? '', url: req.url ?? '' });
      if (profilesUpstreamStatus === 404) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ detail: 'not found' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          data: {
            id: REAL_PROFILE_ID,
            userId: 'u1',
            username: 'u',
            email: 'u1@e.com',
            firstName: 'f',
            lastName: 'l',
            imageUri: 'img',
            dni: 'dni',
            location: 'loc',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            isBlocked: profilesUpstreamIsBlocked,
          },
        }),
      );
    });
    await new Promise<void>((resolve) => profilesServer.listen(0, '127.0.0.1', resolve));
    const profilesBase = `http://127.0.0.1:${(profilesServer.address() as AddressInfo).port}`;

    productsServer = createServer((req, res) => {
      productsReceived.push({
        userId: req.headers['x-user-id'] as string | undefined,
        profileId: req.headers['x-user-profile-id'] as string | undefined,
        role: req.headers['x-user-role'] as string | undefined,
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          data: [],
          pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0, hasMore: false },
        }),
      );
    });
    await new Promise<void>((resolve) => productsServer.listen(0, '127.0.0.1', resolve));
    const productsBase = `http://127.0.0.1:${(productsServer.address() as AddressInfo).port}`;

    const moduleRef = await Test.createTestingModule({
      imports: [
        HttpModule,
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({ PRODUCTS_UPSTREAM_URL: productsBase, PROFILES_UPSTREAM_URL: profilesBase }),
          ],
        }),
        AuthModule,
        ProductsModule,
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
        productsServer.close((err) => (err ? reject(err) : resolve())),
      ),
      new Promise<void>((resolve, reject) =>
        profilesServer.close((err) => (err ? reject(err) : resolve())),
      ),
    ]);
  });

  beforeEach(() => {
    productsReceived.length = 0;
    profilesReceived.length = 0;
    profilesUpstreamStatus = 200;
    profilesUpstreamIsBlocked = false;
    jest.clearAllMocks();
  });

  it('200 sin Authorization header (anónimo explícito)', async () => {
    await request(app.getHttpServer()).get('/api/catalog').expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0].userId).toBeUndefined();
    expect(profilesReceived).toHaveLength(0);
  });

  it('200 cuando el token es inválido/expirado, tratando al caller como anónimo', async () => {
    verifyIdToken.mockRejectedValueOnce(new Error('invalid token'));

    await request(app.getHttpServer())
      .get('/api/catalog')
      .set('Authorization', 'Bearer bad-token')
      .expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0].userId).toBeUndefined();
    expect(profilesReceived).toHaveLength(0);
  });

  it('200 cuando el perfil del usuario está bloqueado, tratando al caller como anónimo', async () => {
    verifyIdToken.mockResolvedValueOnce({ uid: 'u1', email: 'u1@e.com', role: ROLE.CUSTOMER });
    profilesUpstreamIsBlocked = true;

    await request(app.getHttpServer())
      .get('/api/catalog')
      .set('Authorization', 'Bearer firebase-token')
      .expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0].userId).toBeUndefined();
    expect(profilesReceived).toHaveLength(1);
  });

  it('200 cuando el perfil no existe (404 del upstream), tratando al caller como anónimo', async () => {
    verifyIdToken.mockResolvedValueOnce({ uid: 'u1', email: 'u1@e.com', role: ROLE.CUSTOMER });
    profilesUpstreamStatus = 404;

    await request(app.getHttpServer())
      .get('/api/catalog')
      .set('Authorization', 'Bearer firebase-token')
      .expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0].userId).toBeUndefined();
  });

  it('resuelve identidad real cuando el token y el perfil son válidos (no-regresión)', async () => {
    verifyIdToken.mockResolvedValueOnce({ uid: 'u1', email: 'u1@e.com', role: ROLE.CUSTOMER });

    await request(app.getHttpServer())
      .get('/api/catalog')
      .set('Authorization', 'Bearer firebase-token')
      .expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0]).toMatchObject({
      userId: 'u1',
      profileId: String(REAL_PROFILE_ID),
      role: 'customer',
    });
  });
});

describe('GET /api/products/seller/:seller_id — listings de un vendedor (identidad opcional)', () => {
  let app: INestApplication;
  let productsServer: Server;
  let profilesServer: Server;
  const verifyIdToken = jest.fn();
  const REAL_PROFILE_ID = 55;

  const productsReceived: Array<{
    url: string;
    userId?: string;
    profileId?: string;
    role?: string;
  }> = [];
  const profilesReceived: Array<{ method: string; url: string }> = [];

  beforeAll(async () => {
    profilesServer = createServer((req, res) => {
      profilesReceived.push({ method: req.method ?? '', url: req.url ?? '' });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          data: {
            id: REAL_PROFILE_ID,
            userId: 'u1',
            username: 'u',
            email: 'u1@e.com',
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

    productsServer = createServer((req, res) => {
      productsReceived.push({
        url: req.url ?? '',
        userId: req.headers['x-user-id'] as string | undefined,
        profileId: req.headers['x-user-profile-id'] as string | undefined,
        role: req.headers['x-user-role'] as string | undefined,
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          data: [],
          pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0, hasMore: false },
        }),
      );
    });
    await new Promise<void>((resolve) => productsServer.listen(0, '127.0.0.1', resolve));
    const productsBase = `http://127.0.0.1:${(productsServer.address() as AddressInfo).port}`;

    const moduleRef = await Test.createTestingModule({
      imports: [
        HttpModule,
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({ PRODUCTS_UPSTREAM_URL: productsBase, PROFILES_UPSTREAM_URL: profilesBase }),
          ],
        }),
        AuthModule,
        ProductsModule,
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
        productsServer.close((err) => (err ? reject(err) : resolve())),
      ),
      new Promise<void>((resolve, reject) =>
        profilesServer.close((err) => (err ? reject(err) : resolve())),
      ),
    ]);
  });

  beforeEach(() => {
    productsReceived.length = 0;
    profilesReceived.length = 0;
    jest.clearAllMocks();
  });

  it('forwardea a GET /products/seller/:seller_id sin auth (anónimo), sin headers de identidad', async () => {
    await request(app.getHttpServer()).get('/api/products/seller/seller-1').expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0].url).toBe('/products/seller/seller-1');
    expect(productsReceived[0].userId).toBeUndefined();
    expect(profilesReceived).toHaveLength(0);
  });

  it('forwardea los query params de paginación al upstream', async () => {
    await request(app.getHttpServer())
      .get('/api/products/seller/seller-1?page=2&pageSize=5')
      .expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0].url).toBe('/products/seller/seller-1?page=2&pageSize=5');
  });

  it('resuelve identidad real cuando el token y el perfil son válidos', async () => {
    verifyIdToken.mockResolvedValueOnce({ uid: 'u1', email: 'u1@e.com', role: ROLE.CUSTOMER });

    await request(app.getHttpServer())
      .get('/api/products/seller/seller-1')
      .set('Authorization', 'Bearer firebase-token')
      .expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0]).toMatchObject({
      userId: 'u1',
      profileId: String(REAL_PROFILE_ID),
      role: 'customer',
    });
  });

  it('200 tratando al caller como anónimo cuando el token es inválido', async () => {
    verifyIdToken.mockRejectedValueOnce(new Error('invalid token'));

    await request(app.getHttpServer())
      .get('/api/products/seller/seller-1')
      .set('Authorization', 'Bearer bad-token')
      .expect(200);

    expect(productsReceived).toHaveLength(1);
    expect(productsReceived[0].userId).toBeUndefined();
    expect(profilesReceived).toHaveLength(0);
  });
});
