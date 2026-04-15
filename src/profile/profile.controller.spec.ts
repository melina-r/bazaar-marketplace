import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AuthModule } from '../auth/auth.module';
import { TOKEN_VERIFIER } from '../auth/token-verifier.interface';
import { HttpExceptionFilter } from '../http-exception/http-exception.filter';
import { ProfileModule } from './profile.module';

describe('ProfileController (integration)', () => {
  let app: INestApplication;
  const verifyIdToken = jest.fn();

  beforeEach(async () => {
    verifyIdToken.mockReset();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ UPSTREAM_URL: 'http://127.0.0.1:9' })],
        }),
        AuthModule,
        ProfileModule,
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({ verifyIdToken })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/v1/profile returns 401 without Authorization', async () => {
    await request(app.getHttpServer()).get('/api/v1/profile').expect(401);
  });

  it('GET /api/v1/profile returns 401 when token verification fails', async () => {
    verifyIdToken.mockRejectedValue(new Error('invalid'));
    await request(app.getHttpServer())
      .get('/api/v1/profile')
      .set('Authorization', 'Bearer bad')
      .expect(401);
  });

  it('GET /api/v1/profile returns ok when token is valid (stub, no upstream)', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'u1', email: 'a@b.com' });

    const res = await request(app.getHttpServer())
      .get('/api/v1/profile')
      .set('Authorization', 'Bearer valid-jwt')
      .expect(200);

    expect(res.body).toEqual({
      ok: true,
      user: { uid: 'u1', email: 'a@b.com' },
    });
  });

  it('PUT /api/v1/profile returns ok with body when token is valid (stub)', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'u1', email: 'e@e.com' });

    const res = await request(app.getHttpServer())
      .put('/api/v1/profile')
      .set('Authorization', 'Bearer tok')
      .set('Content-Type', 'application/json')
      .send({ displayName: 'Updated' })
      .expect(200);

    expect(res.body).toEqual({
      ok: true,
      user: { uid: 'u1', email: 'e@e.com' },
      body: { displayName: 'Updated' },
    });
  });
});
