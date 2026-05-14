jest.mock('../src/auth/firebase/firebase-admin', () => {
  const getUser = jest.fn();
  const setCustomUserClaims = jest.fn().mockResolvedValue(undefined);
  return {
    getFirebaseAuth: () => ({ getUser, setCustomUserClaims }),
    __mock: { getUser, setCustomUserClaims },
  };
});

import { HttpModule } from '@nestjs/axios';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import request from 'supertest';
import { AuthModule } from '../src/auth/auth.module';
import { ROLE } from '../src/auth/roles';
import { TOKEN_VERIFIER } from '../src/auth/token-verifier.interface';
import { GcpIdTokenService } from '../src/gcp/gcp-id-token.service';
import { HttpExceptionFilter } from '../src/http-exception/http-exception.filter';
import { ProfilesModule } from '../src/profiles/profiles.module';

const firebaseAdminMock: {
  __mock: { getUser: jest.Mock; setCustomUserClaims: jest.Mock };
} = jest.requireMock('../src/auth/firebase/firebase-admin');

describe('bazaar-gateway → bazaar-profiles (e2e contrato mínimo)', () => {
  let app: INestApplication;
  let server: Server;
  let upstreamBase: string;
  const tokenVerifier = { verifyIdToken: jest.fn() };
  const received: Array<{
    method: string;
    url: string;
    auth?: string;
    userId?: string;
    userRole?: string;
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
        const userRole = req.headers['x-user-role'] as string | undefined;
        const contentType = req.headers['content-type'];
        const isJson = contentType?.includes('application/json') ?? false;
        const body = raw && isJson ? (JSON.parse(raw) as unknown) : undefined;
        received.push({
          method: req.method ?? '',
          url: req.url ?? '',
          auth,
          userId,
          userRole,
          contentType,
          body,
          rawBody: raw || undefined,
        });

        const isCreate = req.method === 'POST' && req.url === '/user-profiles';
        const isMe = req.method === 'GET' && req.url === '/user-profiles/me';
        const isGet = req.method === 'GET' && /^\/user-profiles\/\d+$/.test(req.url ?? '');
        const isPut = req.method === 'PUT' && /^\/user-profiles\/\d+$/.test(req.url ?? '');
        const isAdminList =
          req.method === 'GET' && (req.url ?? '').startsWith('/admin/user-profiles');
        const urlPath = (req.url ?? '').split('?')[0] ?? '';
        const isAdminBlock =
          req.method === 'POST' && /^\/admin\/user-profiles\/\d+\/block$/.test(urlPath);
        const isAdminActivate =
          req.method === 'POST' && /^\/admin\/user-profiles\/\d+\/activate$/.test(urlPath);
        const isMetrics = req.method === 'GET' && urlPath === '/metrics/users';

        if (isCreate) {
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              data: {
                id: 1,
                userId: 'u1',
                username: 'u',
                email: 'e@e.com',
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
          return;
        }

        if (isAdminBlock || isAdminActivate) {
          res.writeHead(204);
          res.end();
          return;
        }

        if (isGet) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              data: {
                id: 123,
                userId: 'u1',
                username: 'u',
                email: 'e@e.com',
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
          return;
        }

        if (isPut) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              data: {
                id: 123,
                userId: 'u1',
                username: 'u',
                email: 'e@e.com',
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
          return;
        }

        if (isMe) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              data: {
                id: 99,
                userId: 'u1',
                username: 'me',
                email: 'e@e.com',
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
          return;
        }

        if (isAdminList) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              data: [
                {
                  id: 1,
                  userId: 'u1',
                  username: 'u',
                  email: 'e@e.com',
                  firstName: 'f',
                  lastName: 'l',
                  imageUri: 'img',
                  dni: 'dni',
                  location: 'loc',
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  isBlocked: false,
                },
              ],
              page: 1,
              pageSize: 20,
              count: 1,
            }),
          );
          return;
        }

        if (isMetrics) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              total_users_overall: 10,
              total_users_by_interval: { '2026-01-01': 3 },
            }),
          );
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
          load: [() => ({ PROFILES_UPSTREAM_URL: upstreamBase })],
        }),
        AuthModule,
        ProfilesModule,
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(tokenVerifier)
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
    tokenVerifier.verifyIdToken.mockResolvedValue({
      uid: 'u1',
      email: 'e@e.com',
      role: ROLE.CUSTOMER,
    });
  });

  it('POST /api/user-profiles → POST /user-profiles con Authorization de Cloud Run', async () => {
    received.length = 0;
    firebaseAdminMock.__mock.getUser.mockResolvedValueOnce({
      customClaims: { role: ROLE.CUSTOMER },
    });

    await request(app.getHttpServer())
      .post('/api/user-profiles')
      .set('Authorization', 'Bearer firebase-user-token')
      .set('Content-Type', 'application/json')
      .send({
        username: 'u',
        firstName: 'f',
        lastName: 'l',
        imageUri: 'img',
        dni: 'dni',
        location: 'loc',
      })
      .expect(201);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/user-profiles',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      userRole: ROLE.CUSTOMER,
    });
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('POST /api/user-profiles → no toca el rol cuando el user ya tiene uno', async () => {
    received.length = 0;
    firebaseAdminMock.__mock.getUser.mockResolvedValueOnce({
      customClaims: { role: ROLE.CUSTOMER },
    });

    await request(app.getHttpServer())
      .post('/api/user-profiles')
      .set('Authorization', 'Bearer firebase-user-token')
      .set('Content-Type', 'application/json')
      .send({
        username: 'u',
        firstName: 'f',
        lastName: 'l',
        imageUri: 'img',
        dni: 'dni',
        location: 'loc',
      })
      .expect(201);

    expect(firebaseAdminMock.__mock.getUser).toHaveBeenCalledWith('u1');
    expect(firebaseAdminMock.__mock.setCustomUserClaims).not.toHaveBeenCalled();
  });

  it('POST /api/user-profiles → asigna rol customer cuando el user no tiene rol', async () => {
    received.length = 0;
    firebaseAdminMock.__mock.getUser.mockResolvedValueOnce({});

    await request(app.getHttpServer())
      .post('/api/user-profiles')
      .set('Authorization', 'Bearer firebase-user-token')
      .set('Content-Type', 'application/json')
      .send({
        username: 'u',
        firstName: 'f',
        lastName: 'l',
        imageUri: 'img',
        dni: 'dni',
        location: 'loc',
      })
      .expect(201);

    expect(firebaseAdminMock.__mock.getUser).toHaveBeenCalledWith('u1');
    expect(firebaseAdminMock.__mock.setCustomUserClaims).toHaveBeenCalledWith('u1', {
      role: ROLE.CUSTOMER,
    });
  });

  it('GET /api/user-profiles/me → GET /user-profiles/me con X-User-ID y Authorization de Cloud Run', async () => {
    received.length = 0;

    await request(app.getHttpServer())
      .get('/api/user-profiles/me')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/user-profiles/me',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
    });
  });

  it('GET /api/user-profiles/:id → GET /user-profiles/:id con Authorization de Cloud Run', async () => {
    received.length = 0;

    await request(app.getHttpServer())
      .get('/api/user-profiles/123')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/user-profiles/123',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
    });
  });

  it('PUT /api/user-profiles/:id → PUT /user-profiles/:id con fields multipart forwardeados', async () => {
    received.length = 0;

    await request(app.getHttpServer())
      .put('/api/user-profiles/123')
      .set('Authorization', 'Bearer firebase-user-token')
      .field('firstName', 'Nuevo')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'PUT',
      url: '/user-profiles/123',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
    });
    expect(received[0].contentType).toMatch(/^multipart\/form-data; boundary=/);
    expect(received[0].rawBody).toContain('name="firstName"');
    expect(received[0].rawBody).toContain('Nuevo');
    expect(received[0].auth).not.toBe('Bearer firebase-user-token');
  });

  it('PUT /api/user-profiles/:id con archivo → forwardea fields + file image al upstream', async () => {
    received.length = 0;

    await request(app.getHttpServer())
      .put('/api/user-profiles/123')
      .set('Authorization', 'Bearer firebase-user-token')
      .field('firstName', 'Nuevo')
      .field('username', 'nuevo_user')
      .attach('file', Buffer.from('fake-png-bytes'), {
        filename: 'avatar.png',
        contentType: 'image/png',
      })
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'PUT',
      url: '/user-profiles/123',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
    });
    expect(received[0].contentType).toMatch(/^multipart\/form-data; boundary=/);
    expect(received[0].rawBody).toContain('name="firstName"');
    expect(received[0].rawBody).toContain('Nuevo');
    expect(received[0].rawBody).toContain('name="username"');
    expect(received[0].rawBody).toContain('nuevo_user');
    expect(received[0].rawBody).toContain('name="image"; filename="avatar.png"');
    expect(received[0].rawBody).toContain('fake-png-bytes');
  });

  it('GET /api/admin/user-profiles → GET /admin/user-profiles con query + identidad + Authorization de Cloud Run', async () => {
    received.length = 0;
    tokenVerifier.verifyIdToken.mockResolvedValueOnce({
      uid: 'u1',
      email: 'e@e.com',
      role: ROLE.ADMIN,
    });

    await request(app.getHttpServer())
      .get('/api/admin/user-profiles?page=1&pageSize=20')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(200);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'GET',
      url: '/admin/user-profiles?page=1&pageSize=20',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      userRole: ROLE.ADMIN,
    });
  });

  it('GET /api/admin/user-profiles → reenvía name y email al upstream', async () => {
    received.length = 0;
    tokenVerifier.verifyIdToken.mockResolvedValueOnce({
      uid: 'u1',
      email: 'e@e.com',
      role: ROLE.ADMIN,
    });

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

  it('POST /api/admin/user-profiles/:id/block → upstream POST .../block, 204', async () => {
    received.length = 0;
    tokenVerifier.verifyIdToken.mockResolvedValueOnce({
      uid: 'u1',
      email: 'e@e.com',
      role: ROLE.ADMIN,
    });

    await request(app.getHttpServer())
      .post('/api/admin/user-profiles/42/block')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(204);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/admin/user-profiles/42/block',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      userRole: ROLE.ADMIN,
    });
  });

  it('POST /api/admin/user-profiles/:id/activate → upstream POST .../activate, 204', async () => {
    received.length = 0;
    tokenVerifier.verifyIdToken.mockResolvedValueOnce({
      uid: 'u1',
      email: 'e@e.com',
      role: ROLE.SUPERADMIN,
    });

    await request(app.getHttpServer())
      .post('/api/admin/user-profiles/7/activate')
      .set('Authorization', 'Bearer firebase-user-token')
      .expect(204);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/admin/user-profiles/7/activate',
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      userRole: ROLE.ADMIN,
    });
  });

  it('GET /api/admin/metrics/users → GET /metrics/users con query e identidad admin', async () => {
    received.length = 0;
    tokenVerifier.verifyIdToken.mockResolvedValueOnce({
      uid: 'u1',
      email: 'e@e.com',
      role: ROLE.ADMIN,
    });

    const q = 'startDate=2026-01-01T00:00:00.000Z&endDate=2026-01-31T00:00:00.000Z&interval=daily';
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
      auth: 'Bearer e2e-id-token',
      userId: 'u1',
      userRole: ROLE.ADMIN,
    });
    expect(received[0].url).toMatch(/^\/metrics\/users\?/);
    expect(received[0].url).toContain('interval=daily');
  });
});
