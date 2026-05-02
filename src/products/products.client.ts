import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import type { Role } from '../auth/roles';
import { BAZAAR_PRODUCTS_UPSTREAM } from './products.openapi';
import type {
  CreateProductRequestDto,
  ProductDetailResponseDto,
  UpdateProductRequestDto,
} from './dto';

@Injectable()
export class ProductsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('PRODUCTS_UPSTREAM_URL', 'PRODUCTS_AUDIENCE');
  }

  private identity(userId: string, profileId: number, role: Role | undefined): Record<string, string> {
    const headers: Record<string, string> = {
      'X-User-ID': userId,
      'X-User-Profile-ID': String(profileId),
    };
    if (role) {
      headers['X-User-Role'] = role;
    }
    return headers;
  }

  getProduct(productId: number): Promise<ProductDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.getProduct.path, { product_id: productId });
    return this.upstream.get<ProductDetailResponseDto>(path);
  }

  createProduct(
    userId: string,
    profileId: number,
    role: Role | undefined,
    body: CreateProductRequestDto,
  ): Promise<ProductDetailResponseDto> {
    return this.upstream.post<ProductDetailResponseDto>(
      BAZAAR_PRODUCTS_UPSTREAM.createProduct.path,
      body,
      this.identity(userId, profileId, role),
    );
  }

  updateProduct(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productId: number,
    body: UpdateProductRequestDto,
  ): Promise<ProductDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.updateProduct.path, { product_id: productId });
    return this.upstream.put<ProductDetailResponseDto>(path, body, this.identity(userId, profileId, role));
  }
}
