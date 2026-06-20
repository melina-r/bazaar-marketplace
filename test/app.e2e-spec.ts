import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/http-exception/http-exception.filter';
import { setupOpenApi } from '../src/openapi-setup';

describe('bazaar-gateway (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.PROFILES_UPSTREAM_URL = process.env.PROFILES_UPSTREAM_URL ?? 'http://127.0.0.1:9';
    process.env.CARTS_UPSTREAM_URL = process.env.CARTS_UPSTREAM_URL ?? 'http://127.0.0.1:9';
    process.env.PRODUCTS_UPSTREAM_URL = process.env.PRODUCTS_UPSTREAM_URL ?? 'http://127.0.0.1:9';
    process.env.WISHLISTS_UPSTREAM_URL = process.env.WISHLISTS_UPSTREAM_URL ?? 'http://127.0.0.1:9';
    process.env.REVIEWS_UPSTREAM_URL = process.env.REVIEWS_UPSTREAM_URL ?? 'http://127.0.0.1:9';
    process.env.PAYMENTS_UPSTREAM_URL = process.env.PAYMENTS_UPSTREAM_URL ?? 'http://127.0.0.1:9';
    process.env.ORDERS_UPSTREAM_URL = process.env.ORDERS_UPSTREAM_URL ?? 'http://127.0.0.1:9';
    process.env.NOTIFICATIONS_UPSTREAM_URL =
      process.env.NOTIFICATIONS_UPSTREAM_URL ?? 'http://127.0.0.1:9';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    setupOpenApi(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health', async () => {
    await request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
  });

  it('GET / returns gateway metadata', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.body).toMatchObject({
      service: 'bazaar-gateway',
      role: 'api-gateway',
      proxyPrefix: '/api',
      openApi: '/docs',
    });
  });

  it('GET /docs sirve Swagger UI', async () => {
    await request(app.getHttpServer()).get('/docs').expect(200);
  });

  it('GET /docs/json expone el OpenAPI', async () => {
    const res = await request(app.getHttpServer()).get('/docs/json').expect(200);
    expect(res.body).toMatchObject({ openapi: '3.0.0', info: { title: 'Bazaar Gateway' } });
  });

  it('GET /api/user-profiles/me returns 401 without Firebase token', async () => {
    await request(app.getHttpServer()).get('/api/user-profiles/me').expect(401);
  });

  it('GET /api/admin/health/products/livez exige Firebase (backoffice)', async () => {
    await request(app.getHttpServer()).get('/api/admin/health/products/livez').expect(401);
  });
});
