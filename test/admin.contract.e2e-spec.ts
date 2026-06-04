jest.mock('../src/auth/firebase/firebase-admin', () => {
  const getUser = jest.fn();
  const setCustomUserClaims = jest.fn();
  const revokeRefreshTokens = jest.fn();
  return {
    getFirebaseAuth: () => ({ getUser, setCustomUserClaims, revokeRefreshTokens }),
    __mock: { getUser, setCustomUserClaims, revokeRefreshTokens },
  };
});

import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdminModule } from '../src/admin/admin.module';
import { AuthModule } from '../src/auth/auth.module';
import { ROLE, type Role } from '../src/auth/roles';
import { TOKEN_VERIFIER } from '../src/auth/token-verifier.interface';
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
  const verifyIdToken = jest.fn();

  function asUser(uid: string, role?: Role) {
    verifyIdToken.mockResolvedValueOnce({ uid, email: `${uid}@e.com`, role });
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              PRODUCTS_UPSTREAM_URL: 'http://127.0.0.1:9',
              PROFILES_UPSTREAM_URL: 'http://127.0.0.1:9',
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
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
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
});
