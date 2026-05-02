import { HttpService } from '@nestjs/axios';
import { HttpException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { GcpIdTokenService } from '../gcp/gcp-id-token.service';
import type {
  CreateProductRequestDto,
  ProductDetailResponseDto,
  UpdateProductRequestDto,
} from './dto';
import { BAZAAR_PRODUCTS_UPSTREAM } from './products.openapi';

@Injectable()
export class ProductsClient {
  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly gcpIdToken: GcpIdTokenService,
  ) {}

  private upstreamBase(): string {
    return this.config.getOrThrow<string>('PRODUCTS_UPSTREAM_URL').replace(/\/$/, '');
  }

  async getProduct(productId: number): Promise<ProductDetailResponseDto> {
    const path = BAZAAR_PRODUCTS_UPSTREAM.getProduct.path.replace(
      '{product_id}',
      String(productId),
    );
    const url = `${this.upstreamBase()}${path}`;
    const authorization = await this.gcpIdToken.getAuthorizationHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.get<ProductDetailResponseDto>(url, {
          headers: { Authorization: authorization },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async createProduct(
    userId: string,
    profileId: number,
    role: string,
    body: CreateProductRequestDto,
  ): Promise<ProductDetailResponseDto> {
    const url = `${this.upstreamBase()}${BAZAAR_PRODUCTS_UPSTREAM.createProduct.path}`;
    const authorization = await this.gcpIdToken.getAuthorizationHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.post<ProductDetailResponseDto>(url, body, {
          headers: {
            Authorization: authorization,
            'Content-Type': 'application/json',
            'X-User-ID': userId,
            'X-User-Profile-ID': String(profileId),
            'X-User-Role': role,
          },
        }),
      );
      return data;
    } catch (err) {
      this.rethrowUpstreamHttp(err);
    }
  }

  async updateProduct(
    userId: string,
    profileId: number,
    role: string,
    productId: number,
    body: UpdateProductRequestDto,
  ): Promise<ProductDetailResponseDto> {
    const path = BAZAAR_PRODUCTS_UPSTREAM.updateProduct.path.replace(
      '{product_id}',
      String(productId),
    );
    const url = `${this.upstreamBase()}${path}`;
    const authorization = await this.gcpIdToken.getAuthorizationHeader();
    try {
      const { data } = await firstValueFrom(
        this.http.put<ProductDetailResponseDto>(url, body, {
          headers: {
            Authorization: authorization,
            'Content-Type': 'application/json',
            'X-User-ID': userId,
            'X-User-Profile-ID': String(profileId),
            'X-User-Role': role,
          },
        }),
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
