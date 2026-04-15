import { HttpService } from '@nestjs/axios';
import { HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { AxiosError, AxiosHeaders } from 'axios';
import { of, throwError } from 'rxjs';
import { GcpIdTokenService } from '../gcp/gcp-id-token.service';
import { ProfileHttpClient } from './profile-http.client';

describe('ProfileHttpClient', () => {
  const getAuthorizationHeader = jest.fn();
  const httpGet = jest.fn();
  const httpPut = jest.fn();
  let client: ProfileHttpClient;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfileHttpClient,
        {
          provide: HttpService,
          useValue: {
            get: httpGet,
            put: httpPut,
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: () => 'https://profiles-test-xx.a.run.app',
          },
        },
        {
          provide: GcpIdTokenService,
          useValue: { getAuthorizationHeader },
        },
      ],
    }).compile();

    client = moduleRef.get(ProfileHttpClient);
    getAuthorizationHeader.mockReset();
    getAuthorizationHeader.mockResolvedValue('Bearer mocked-id-token');
    httpGet.mockReset();
    httpPut.mockReset();
  });

  it('GET upstream usa Authorization con ID token de Cloud Run (no el del usuario)', async () => {
    httpGet.mockReturnValue(of({ data: { name: 'x' } }));

    await client.forwardGetMyProfile();

    expect(getAuthorizationHeader).toHaveBeenCalled();
    expect(httpGet).toHaveBeenCalledWith('https://profiles-test-xx.a.run.app/api/v1/profile', {
      headers: { Authorization: 'Bearer mocked-id-token' },
    });
  });

  it('PUT upstream incluye Content-Type y Authorization con ID token', async () => {
    httpPut.mockReturnValue(of({ data: { saved: true } }));

    await client.forwardPutMyProfile({ displayName: 'n' });

    expect(httpPut).toHaveBeenCalledWith(
      'https://profiles-test-xx.a.run.app/api/v1/profile',
      { displayName: 'n' },
      {
        headers: {
          Authorization: 'Bearer mocked-id-token',
          'Content-Type': 'application/json',
        },
      },
    );
  });

  it('propaga HttpException cuando upstream responde con status', async () => {
    const axiosErr = new AxiosError('bad');
    axiosErr.response = {
      status: 404,
      data: { detail: 'missing' },
      headers: {},
      statusText: 'Not Found',
      config: { headers: new AxiosHeaders() },
    };
    httpGet.mockReturnValue(throwError(() => axiosErr));

    let caught: unknown;
    try {
      await client.forwardGetMyProfile();
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(HttpException);
    expect((caught as HttpException).getStatus()).toBe(404);
  });
});
