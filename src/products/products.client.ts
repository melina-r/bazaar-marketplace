import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import type { Role } from '../auth/roles';
import { BAZAAR_PRODUCTS_UPSTREAM } from './products.openapi';
import type {
  CatalogResponseDto,
  CreateProductRequestDto,
  MultipleProductsResponseDto,
  ProductDetailResponseDto,
  UpdateProductRequestDto,
} from './dto';

export type CatalogQuery = {
  page?: string | string[];
  pageSize?: string | string[];
  searchTerm?: string | string[];
  categories?: string | string[];
  minPrice?: string | string[];
  maxPrice?: string | string[];
};

@Injectable()
export class ProductsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('PRODUCTS_UPSTREAM_URL', 'PRODUCTS_AUDIENCE');
  }

  private identity(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      'X-User-ID': userId,
      'X-User-Profile-ID': String(profileId),
    };
    if (role) {
      headers['X-User-Role'] = role;
    }
    return headers;
  }

  async getCatalog(query: CatalogQuery): Promise<CatalogResponseDto> {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) {
        for (const v of value) search.append(key, v);
      } else {
        search.append(key, value);
      }
    }
    const qs = search.toString();
    const path = qs
      ? `${BAZAAR_PRODUCTS_UPSTREAM.getCatalog.path}?${qs}`
      : BAZAAR_PRODUCTS_UPSTREAM.getCatalog.path;
    type UpstreamCatalogItem = CatalogResponseDto['data'][number] & { sellerId?: string };
    type UpstreamCatalogResponse = Omit<CatalogResponseDto, 'data'> & {
      data: UpstreamCatalogItem[];
    };
    const response = await this.upstream.get<UpstreamCatalogResponse>(path);
    return {
      ...response,
      data: response.data.map(({ sellerId: _sellerId, ...item }) => item),
    };
  }

  getMyProducts(
    userId: string,
    profileId: number,
    role: Role | undefined,
  ): Promise<MultipleProductsResponseDto> {
    return this.upstream.get<MultipleProductsResponseDto>(
      BAZAAR_PRODUCTS_UPSTREAM.getMyProducts.path,
      this.identity(userId, profileId, role),
    );
  }

  getProduct(productId: number): Promise<ProductDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.getProduct.path, {
      product_id: productId,
    });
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
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.updateProduct.path, {
      product_id: productId,
    });
    return this.upstream.put<ProductDetailResponseDto>(
      path,
      body,
      this.identity(userId, profileId, role),
    );
  }
}
