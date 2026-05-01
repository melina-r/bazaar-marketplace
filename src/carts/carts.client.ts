import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { resolveCloudRunAudience } from '../gcp/cloud-run-audience';
import { GcpIdTokenService } from '../gcp/gcp-id-token.service';
import type {
  AddCartItemRequestDto,
  CartItemsResponseDto,
  UpdateCartItemRequestDto,
} from './dto';
import { BAZAAR_CARTS_UPSTREAM } from './carts.openapi';

const UPSTREAM_ROLE = 'customer';

@Injectable()
export class CartsClient {
  private readonly upstreamBase: string;
  private readonly audience: string;

  constructor(
    private readonly http: HttpService,
    private readonly gcpIdToken: GcpIdTokenService,
    config: ConfigService,
  ) {
    const upstream = config.getOrThrow<string>('CARTS_UPSTREAM_URL');
    this.upstreamBase = upstream.replace(/\/$/, '');
    this.audience = resolveCloudRunAudience(upstream, config.get<string>('CARTS_AUDIENCE'));
  }

  private async authHeaders(userId: string): Promise<Record<string, string>> {
    const authorization = await this.gcpIdToken.getAuthorizationHeader(this.audience);
    return {
      Authorization: authorization,
      'X-User-ID': userId,
      'X-User-Role': UPSTREAM_ROLE,
    };
  }

  async getMyCart(userId: string): Promise<CartItemsResponseDto> {
    const url = `${this.upstreamBase}${BAZAAR_CARTS_UPSTREAM.getMyCart.path}`;
    try {
      const { data } = await firstValueFrom(
        this.http.get<CartItemsResponseDto>(url, { headers: await this.authHeaders(userId) }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async clearMyCart(userId: string): Promise<CartItemsResponseDto> {
    const url = `${this.upstreamBase}${BAZAAR_CARTS_UPSTREAM.clearMyCart.path}`;
    try {
      const { data } = await firstValueFrom(
        this.http.delete<CartItemsResponseDto>(url, { headers: await this.authHeaders(userId) }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async addItemToMyCart(
    userId: string,
    body: AddCartItemRequestDto,
  ): Promise<CartItemsResponseDto> {
    const url = `${this.upstreamBase}${BAZAAR_CARTS_UPSTREAM.addItemToMyCart.path}`;
    try {
      const { data } = await firstValueFrom(
        this.http.post<CartItemsResponseDto>(url, body, {
          headers: { ...(await this.authHeaders(userId)), 'Content-Type': 'application/json' },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async updateItemInMyCart(
    userId: string,
    productId: string,
    body: UpdateCartItemRequestDto,
  ): Promise<CartItemsResponseDto> {
    const path = BAZAAR_CARTS_UPSTREAM.updateItemInMyCart.path.replace(
      '{product_id}',
      encodeURIComponent(productId),
    );
    const url = `${this.upstreamBase}${path}`;
    try {
      const { data } = await firstValueFrom(
        this.http.put<CartItemsResponseDto>(url, body, {
          headers: { ...(await this.authHeaders(userId)), 'Content-Type': 'application/json' },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async removeItemFromMyCart(userId: string, productId: string): Promise<CartItemsResponseDto> {
    const path = BAZAAR_CARTS_UPSTREAM.removeItemFromMyCart.path.replace(
      '{product_id}',
      encodeURIComponent(productId),
    );
    const url = `${this.upstreamBase}${path}`;
    try {
      const { data } = await firstValueFrom(
        this.http.delete<CartItemsResponseDto>(url, { headers: await this.authHeaders(userId) }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  private rethrowUpstreamHttp(error: unknown): never {
    if (!isAxiosError(error) || error.response === undefined) {
      throw error;
    }
    const res = error.response;
    const status = res.status;
    const data = res.data as unknown;
    const body = data == null ? { detail: error.message } : data;
    throw new HttpException(body as string | Record<string, unknown>, status);
  }
}
