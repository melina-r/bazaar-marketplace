import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ProductStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
}

export enum ProductCategory {
  ELECTRONICS = 'electronics',
  FASHION = 'fashion',
  HOME = 'home',
  BOOKS = 'books',
  TOYS = 'toys',
  SPORTS = 'sports',
  BEAUTY = 'beauty',
  AUTOMOTIVE = 'automotive',
  OTHER = 'other',
}

/** Orden del catálogo (upstream `CatalogSort`). */
export enum CatalogSort {
  PRICE_ASC = 'priceAsc',
  PRICE_DESC = 'priceDesc',
  RECENT = 'recent',
}

export class CreateProductRequestDto {
  @ApiProperty({ enum: ProductCategory })
  category!: ProductCategory;

  @ApiProperty({ minLength: 3, maxLength: 120 })
  title!: string;

  @ApiProperty({ maxLength: 1000 })
  description!: string;

  @ApiProperty({ minimum: 0.01 })
  unitPrice!: number;

  @ApiProperty({ minimum: 1, description: 'Stock inicial (entero > 0)' })
  initialStock!: number;

  @ApiPropertyOptional({ enum: ProductStatus, default: ProductStatus.ACTIVE })
  status?: ProductStatus;
}

export class CreateProductMultipartRequestDto extends CreateProductRequestDto {
  @ApiProperty({
    type: 'array',
    items: { type: 'string', format: 'binary' },
    description: 'Product images (1 to 5)',
  })
  images!: unknown[];
}

export class UpdateProductRequestDto {
  @ApiProperty({ enum: ProductCategory })
  category!: ProductCategory;

  @ApiProperty({ minLength: 3, maxLength: 120 })
  title!: string;

  @ApiProperty({ maxLength: 1000 })
  description!: string;

  @ApiProperty({ type: [String], description: 'S3 URLs of images to keep' })
  // Multer normaliza un único valor a string y múltiples a string[]; aceptamos ambos.
  existingImageUris!: string | string[];

  @ApiPropertyOptional({
    type: [String],
    description: 'Final image order. Tokens are existing URIs or "__new__:N" placeholders.',
  })
  imageOrder?: string | string[];

  @ApiProperty({ minimum: 0.01 })
  unitPrice!: number;

  @ApiProperty({ minimum: 0 })
  stock!: number;

  @ApiProperty({ enum: ProductStatus })
  status!: ProductStatus;
}

export class UpdateProductMultipartRequestDto extends UpdateProductRequestDto {
  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'string', format: 'binary' },
    description: 'New product images to upload',
  })
  images?: unknown[];
}

export class ProductListItemResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty({ enum: ProductCategory })
  category!: ProductCategory;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  unitPrice!: number;

  @ApiProperty()
  imageUri!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class PaginationResponseDto {
  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;

  @ApiProperty()
  total!: number;

  @ApiProperty()
  totalPages!: number;

  @ApiProperty()
  hasMore!: boolean;
}

export class ProductListResponseDto {
  @ApiProperty({ type: [ProductListItemResponseDto] })
  data!: ProductListItemResponseDto[];

  @ApiProperty({ type: PaginationResponseDto })
  pagination!: PaginationResponseDto;
}

export class ProductStatusHistoryRecordDto {
  @ApiProperty()
  changedBy!: string;

  @ApiProperty()
  fieldName!: string;

  @ApiProperty()
  oldStatus!: string;

  @ApiProperty()
  newStatus!: string;

  @ApiProperty({ format: 'date-time' })
  changedAt!: string;
}

export class ProductStatusHistoryResponseDto {
  @ApiProperty({ type: [ProductStatusHistoryRecordDto] })
  data!: ProductStatusHistoryRecordDto[];
}

export class ProductDetailResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  sellerId!: string;

  @ApiProperty({ enum: ProductCategory })
  category!: ProductCategory;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ type: [String] })
  imageUris!: string[];

  @ApiProperty()
  unitPrice!: number;

  @ApiProperty()
  stock!: number;

  @ApiProperty({ enum: ProductStatus })
  status!: ProductStatus;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class MultipleProductsResponseDto {
  @ApiProperty({ type: [ProductDetailResponseDto] })
  data!: ProductDetailResponseDto[];
}

/** Respuesta envuelta del upstream bazaar-products (POST/GET/PUT de un producto). */
export type SingleProductUpstreamResponse = { data: ProductDetailResponseDto };

export enum ProductAdminStatus {
  ALLOWED = 'allowed',
  BLOCKED = 'blocked',
}

export class AdminProductResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  sellerId!: string;

  @ApiProperty({ enum: ProductCategory })
  category!: ProductCategory;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ type: [String] })
  imageUris!: string[];

  @ApiProperty()
  unitPrice!: number;

  @ApiProperty()
  stock!: number;

  @ApiProperty({ enum: ProductStatus })
  status!: ProductStatus;

  @ApiProperty({ enum: ProductAdminStatus })
  adminStatus!: ProductAdminStatus;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class AdminUpdateProductRequestDto {
  @ApiProperty({ enum: ProductCategory })
  category!: ProductCategory;

  @ApiProperty({ minLength: 3, maxLength: 120 })
  title!: string;

  @ApiProperty({ maxLength: 1000 })
  description!: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'URIs de imágenes (opcional en el upstream)',
  })
  imageUris?: string[];

  @ApiProperty({ minimum: 0.01 })
  unitPrice!: number;

  @ApiProperty({ minimum: 0 })
  stock!: number;

  @ApiProperty({ enum: ProductStatus })
  status!: ProductStatus;

  @ApiProperty({ enum: ProductAdminStatus })
  adminStatus!: ProductAdminStatus;
}

export class MultipleAdminProductsResponseDto {
  @ApiProperty({ type: [AdminProductResponseDto] })
  data!: AdminProductResponseDto[];

  @ApiProperty({ type: PaginationResponseDto })
  pagination!: PaginationResponseDto;
}

/** Respuesta envuelta del upstream para un producto admin. */
export type SingleAdminProductUpstreamResponse = { data: AdminProductResponseDto };
