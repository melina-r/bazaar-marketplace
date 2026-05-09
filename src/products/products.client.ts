import { Injectable } from '@nestjs/common';
import FormData from 'form-data';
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

  private appendImages(form: FormData, images: Express.Multer.File[]): void {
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
    return this.upstream.get<ProductDetailResponseDto>(path, {
      'X-User-ID': '-',
      'X-User-Profile-ID': '-',
      'X-User-Role': 'customer',
    });
  }

  createProduct(
    userId: string,
    profileId: number,
    role: Role | undefined,
    body: CreateProductRequestDto,
    images: Express.Multer.File[],
  ): Promise<ProductDetailResponseDto> {
    const form = new FormData();
    form.append('category', body.category);
    form.append('title', body.title);
    form.append('description', body.description);
    form.append('unitPrice', String(body.unitPrice));
    form.append('initialStock', String(body.initialStock));
    if (body.status) form.append('status', body.status);
    this.appendImages(form, images);

    return this.upstream.post<ProductDetailResponseDto>(
      BAZAAR_PRODUCTS_UPSTREAM.createProduct.path,
      form,
      { ...this.identity(userId, profileId, role), ...form.getHeaders() },
    );
  }

  updateProduct(
    userId: string,
    profileId: number,
    role: Role | undefined,
    productId: number,
    body: UpdateProductRequestDto,
    images: Express.Multer.File[],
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
    return this.upstream.put<ProductDetailResponseDto>(
      path,
      form,
      { ...this.identity(userId, profileId, role), ...form.getHeaders() },
    );
  }
}
