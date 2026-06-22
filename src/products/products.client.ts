import { Injectable } from '@nestjs/common';
import { ROLE, type Role } from '../auth/roles';
import FormData from 'form-data';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { BAZAAR_PRODUCTS_UPSTREAM } from './products.openapi';
import type {
  AdminProductResponseDto,
  AdminUpdateProductRequestDto,
  ProductListResponseDto,
  CreateProductRequestDto,
  MultipleAdminProductsResponseDto,
  MultipleProductsResponseDto,
  ProductDetailResponseDto,
  ProductStatusHistoryResponseDto,
  SingleAdminProductUpstreamResponse,
  SingleProductUpstreamResponse,
  UpdateProductRequestDto,
} from './dto';
import type { ProductMultipartImageFile } from './product-upload.types';

/** Identidad sintética para GET público de producto (el upstream exige headers de gateway). */
const ANONYMOUS_PUBLIC_PRODUCT_VIEWER_ID = 'anonymous';

export type CatalogQuery = {
  page?: string | string[];
  pageSize?: string | string[];
  searchTerm?: string | string[];
  categories?: string | string[];
  minPrice?: string | string[];
  maxPrice?: string | string[];
  sort?: string | string[];
};

export type UserIdentity = {
  userId: string;
  profileId: number;
  role?: Role;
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
    const upstreamRole = role === ROLE.SUPERADMIN ? ROLE.ADMIN : (role ?? ROLE.CUSTOMER);
    return {
      'X-User-ID': userId,
      'X-User-Profile-ID': String(profileId),
      'X-User-Role': upstreamRole,
    };
  }

  private appendImages(form: FormData, images: ProductMultipartImageFile[]): void {
    for (const image of images) {
      form.append('images', image.buffer, {
        filename: image.originalname,
        contentType: image.mimetype,
      });
    }
  }

  // Multer entrega los campos repetidos del multipart como string (1 valor) o string[] (≥2).
  // Esto los normaliza para que iteremos siempre sobre un array.
  private toArray(value: string | string[] | undefined | null): string[] {
    if (value === undefined || value === null) return [];
    return Array.isArray(value) ? value : [value];
  }

  async getCatalog(query: CatalogQuery, identity?: UserIdentity): Promise<ProductListResponseDto> {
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
    return this.upstream.get<ProductListResponseDto>(
      path,
      identity ? this.identity(identity.userId, identity.profileId, identity.role) : undefined,
    );
  }

  async getSellerListings(
    sellerId: string,
    query: CatalogQuery,
    identity?: UserIdentity,
  ): Promise<ProductListResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.getSellerListings.path, {
      seller_id: sellerId,
    });
    const search = new URLSearchParams();
    for (const key of ['page', 'pageSize'] as const) {
      for (const v of this.toArray(query[key])) search.append(key, v);
    }
    const qs = search.toString();
    return this.upstream.get<ProductListResponseDto>(
      qs ? `${path}?${qs}` : path,
      identity ? this.identity(identity.userId, identity.profileId, identity.role) : undefined,
    );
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

  getProductsByIds(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productIds: number[],
  ): Promise<MultipleProductsResponseDto> {
    const search = new URLSearchParams();
    for (const id of productIds) {
      search.append('ids', String(id));
    }
    const query = search.toString();
    const path = query
      ? `${BAZAAR_PRODUCTS_UPSTREAM.getProductsByIds.path}?${query}`
      : BAZAAR_PRODUCTS_UPSTREAM.getProductsByIds.path;
    return this.upstream.get<MultipleProductsResponseDto>(
      path,
      this.identity(userId, profileId, role),
    );
  }

  adminListProducts(
    userId: string,
    profileId: number,
    role: Role | undefined,
    query: { page?: number; pageSize?: number; query?: string },
  ): Promise<MultipleAdminProductsResponseDto> {
    const search = new URLSearchParams();
    if (query.page !== undefined) search.set('page', String(query.page));
    if (query.pageSize !== undefined) search.set('pageSize', String(query.pageSize));
    if (query.query !== undefined) search.set('query', query.query);
    const qs = search.toString();
    const path = qs
      ? `${BAZAAR_PRODUCTS_UPSTREAM.adminListProducts.path}?${qs}`
      : BAZAAR_PRODUCTS_UPSTREAM.adminListProducts.path;
    return this.upstream.get<MultipleAdminProductsResponseDto>(
      path,
      this.identity(userId, profileId, role),
    );
  }

  async adminGetProduct(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productId: number,
  ): Promise<AdminProductResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.adminGetProduct.path, {
      product_id: productId,
    });
    const wrapped = await this.upstream.get<SingleAdminProductUpstreamResponse>(
      path,
      this.identity(userId, profileId, role),
    );
    return wrapped.data;
  }

  async adminUpdateProduct(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productId: number,
    body: AdminUpdateProductRequestDto,
  ): Promise<AdminProductResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.adminUpdateProduct.path, {
      product_id: productId,
    });
    const wrapped = await this.upstream.put<SingleAdminProductUpstreamResponse>(
      path,
      body,
      this.identity(userId, profileId, role),
    );
    return wrapped.data;
  }

  async adminGetProductStatusHistory(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productId: number,
  ): Promise<ProductStatusHistoryResponseDto> {
    const path = this.upstream.buildPath(
      BAZAAR_PRODUCTS_UPSTREAM.adminGetProductStatusHistory.path,
      {
        product_id: productId,
      },
    );
    return this.upstream.get<ProductStatusHistoryResponseDto>(
      path,
      this.identity(userId, profileId, role),
    );
  }

  async internalBlockSeller(
    userId: string,
    profileId: number,
    role: Role | undefined,
    sellerId: string,
  ): Promise<void> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.internalBlockSeller.path, {
      seller_id: sellerId,
    });
    await this.upstream.post<unknown>(path, undefined, this.identity(userId, profileId, role));
  }

  async internalActivateSeller(
    userId: string,
    profileId: number,
    role: Role | undefined,
    sellerId: string,
  ): Promise<void> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.internalActivateSeller.path, {
      seller_id: sellerId,
    });
    await this.upstream.post<unknown>(path, undefined, this.identity(userId, profileId, role));
  }

  async getProduct(productId: number): Promise<ProductDetailResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.getProduct.path, {
      product_id: productId,
    });
    const wrapped = await this.upstream.get<SingleProductUpstreamResponse>(
      path,
      this.identity(ANONYMOUS_PUBLIC_PRODUCT_VIEWER_ID, 0, ROLE.CUSTOMER),
    );
    return wrapped.data;
  }

  async createProduct(
    userId: string,
    profileId: number,
    role: Role | undefined,
    body: CreateProductRequestDto,
    images: ProductMultipartImageFile[],
  ): Promise<ProductDetailResponseDto> {
    const form = new FormData();
    form.append('category', body.category);
    form.append('title', body.title);
    form.append('description', body.description);
    form.append('unitPrice', String(body.unitPrice));
    form.append('initialStock', String(body.initialStock));
    if (body.status) form.append('status', body.status);
    this.appendImages(form, images);

    const wrapped = await this.upstream.post<SingleProductUpstreamResponse>(
      BAZAAR_PRODUCTS_UPSTREAM.createProduct.path,
      form,
      { ...this.identity(userId, profileId, role), ...form.getHeaders() },
    );
    return wrapped.data;
  }

  async updateProduct(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productId: number,
    body: UpdateProductRequestDto,
    images: ProductMultipartImageFile[],
  ): Promise<ProductDetailResponseDto> {
    const form = new FormData();
    form.append('category', body.category);
    form.append('title', body.title);
    form.append('description', body.description);
    form.append('unitPrice', String(body.unitPrice));
    form.append('stock', String(body.stock));
    form.append('status', body.status);
    for (const uri of this.toArray(body.existingImageUris)) form.append('existingImageUris', uri);
    for (const token of this.toArray(body.imageOrder)) form.append('imageOrder', token);
    this.appendImages(form, images);

    const path = this.upstream.buildPath(BAZAAR_PRODUCTS_UPSTREAM.updateProduct.path, {
      product_id: productId,
    });
    const wrapped = await this.upstream.put<SingleProductUpstreamResponse>(path, form, {
      ...this.identity(userId, profileId, role),
      ...form.getHeaders(),
    });
    return wrapped.data;
  }
}
