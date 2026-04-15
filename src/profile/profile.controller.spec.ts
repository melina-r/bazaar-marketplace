import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AuthModule } from '../auth/auth.module';
import { TOKEN_VERIFIER } from '../auth/token-verifier.interface';
import { HttpExceptionFilter } from '../http-exception/http-exception.filter';
import { PROFILE_CLIENT } from './profile-client.interface';
import { ProfileModule } from './profile.module';

describe('ProfileController (integration)', () => {
  let app: INestApplication;
  const verifyIdToken = jest.fn();
  const forwardGetMyProfile = jest.fn();
  const forwardPutMyProfile = jest.fn();

  beforeEach(async () => {
    verifyIdToken.mockReset();
    forwardGetMyProfile.mockReset();
    forwardPutMyProfile.mockReset();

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
      .overrideProvider(PROFILE_CLIENT)
      .useValue({ forwardGetMyProfile, forwardPutMyProfile })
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

  it('GET /api/v1/profile devuelve lo que responde el cliente de profiles cuando el token es válido', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'u1', email: 'a@b.com' });
    forwardGetMyProfile.mockResolvedValue({ from: 'profiles', profile: { uid: 'u1' } });

    const res = await request(app.getHttpServer())
      .get('/api/v1/profile')
      .set('Authorization', 'Bearer valid-jwt')
      .expect(200);

    expect(forwardGetMyProfile).toHaveBeenCalledTimes(1);
    expect(res.body).toEqual({ from: 'profiles', profile: { uid: 'u1' } });
  });

  it('PUT /api/v1/profile delega body al cliente de profiles cuando el token es válido', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'u1', email: 'e@e.com' });
    forwardPutMyProfile.mockResolvedValue({ saved: true });

    const res = await request(app.getHttpServer())
      .put('/api/v1/profile')
      .set('Authorization', 'Bearer tok')
      .set('Content-Type', 'application/json')
      .send({ displayName: 'Updated' })
      .expect(200);

    expect(forwardPutMyProfile).toHaveBeenCalledWith({ displayName: 'Updated' });
    expect(res.body).toEqual({ saved: true });
  });
});
