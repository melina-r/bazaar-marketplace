import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import { GcpIdTokenService } from '../src/gcp/gcp-id-token.service';
import { ProfileHttpClient } from '../src/profile/profile-http.client';

describe('ProfileHttpClient → upstream (e2e mínimo)', () => {
  let server: Server;
  let lastAuthorization: string | undefined;
  let upstreamBase: string;

  beforeAll(async () => {
    server = createServer((req, res) => {
      lastAuthorization = req.headers.authorization;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as AddressInfo;
    upstreamBase = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('Axios envía Authorization: Bearer <ID token simulado> al upstream', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        HttpModule,
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ UPSTREAM_URL: upstreamBase })],
        }),
      ],
      providers: [
        ProfileHttpClient,
        {
          provide: GcpIdTokenService,
          useValue: {
            getAuthorizationHeader: jest.fn().mockResolvedValue('Bearer e2e-simulated-id-token'),
          },
        },
      ],
    }).compile();

    const profile = moduleRef.get(ProfileHttpClient);
    await profile.forwardGetMyProfile();

    expect(lastAuthorization).toBe('Bearer e2e-simulated-id-token');
    await moduleRef.close();
  });
});
