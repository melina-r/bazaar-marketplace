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
import { TOKEN_VERIFIER } from '../src/auth/token-verifier.interface';
import { GcpIdTokenService } from '../src/gcp/gcp-id-token.service';
import { HttpExceptionFilter } from '../src/http-exception/http-exception.filter';
import { NotificationsModule } from '../src/notifications/notifications.module';
import { ProfileResolverGuard } from '../src/profiles/profile-resolver.guard';
import type { RequestWithProfile } from '../src/profiles/request-with-profile';

const PROFILE_ID = 42;

describe('bazaar-gateway → bazaar-notifications (e2e contrato mínimo)', () => {
  let app: INestApplication;
  let server: Server;
  let upstreamBase: string;
  const received: Array<{
    method: string;
    url: string;
    auth?: string;
    profileId?: string;
    body?: unknown;
  }> = [];

  beforeAll(async () => {
    server = createServer((req, res) => {
      let raw = '';
      req.on('data', (c) => (raw += String(c)));
      req.on('end', () => {
        const auth = req.headers.authorization;
        const profileId = req.headers['x-profile-id'] as string | undefined;
        const contentType = req.headers['content-type'];
        const isJson = contentType?.includes('application/json') ?? false;
        const body = raw && isJson ? (JSON.parse(raw) as unknown) : undefined;
        received.push({ method: req.method ?? '', url: req.url ?? '', auth, profileId, body });

        const isRegister = req.method === 'POST' && req.url === '/devices';
        const isUnregister = req.method === 'DELETE' && /^\/devices\/[^/]+$/.test(req.url ?? '');

        if (isRegister) {
          res.writeHead(201);
          res.end();
          return;
        }
        if (isUnregister) {
          res.writeHead(204);
          res.end();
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
              NOTIFICATIONS_UPSTREAM_URL: upstreamBase,
              PROFILES_UPSTREAM_URL: 'http://127.0.0.1:9',
            }),
          ],
        }),
        AuthModule,
        NotificationsModule,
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

  it('POST /api/devices → POST /devices con X-Profile-ID y body', async () => {
    const body = { pushToken: 'device-token-abc' };

    await request(app.getHttpServer())
      .post('/api/devices')
      .set('Authorization', 'Bearer firebase-token')
      .send(body)
      .expect(201);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'POST',
      url: '/devices',
      auth: 'Bearer e2e-id-token',
      profileId: String(PROFILE_ID),
    });
    expect(received[0].body).toEqual(body);
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('POST /api/devices → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer())
      .post('/api/devices')
      .send({ pushToken: 'token' })
      .expect(401);

    expect(received).toHaveLength(0);
  });

  it('DELETE /api/devices/:pushToken → DELETE /devices/:pushToken con X-Profile-ID', async () => {
    await request(app.getHttpServer())
      .delete('/api/devices/device-token-abc')
      .set('Authorization', 'Bearer firebase-token')
      .expect(204);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      method: 'DELETE',
      url: '/devices/device-token-abc',
      auth: 'Bearer e2e-id-token',
      profileId: String(PROFILE_ID),
    });
    expect(received[0].auth).not.toBe('Bearer firebase-token');
  });

  it('DELETE /api/devices/:pushToken → 401 sin token de Firebase', async () => {
    await request(app.getHttpServer()).delete('/api/devices/device-token-abc').expect(401);

    expect(received).toHaveLength(0);
  });
});
