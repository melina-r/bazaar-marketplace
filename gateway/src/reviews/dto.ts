import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductReviewRequestDto {
  @ApiProperty({ minLength: 1, maxLength: 255 })
  orderId!: string;

  @ApiProperty({ minLength: 1, maxLength: 255 })
  productId!: string;

  @ApiProperty({ minimum: 1, maximum: 5 })
  score!: number;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  comment?: string | null;
}

export class ProductReviewResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  orderId!: string;

  @ApiProperty()
  productId!: string;

  @ApiProperty()
  buyerProfileId!: string;

  @ApiProperty()
  score!: number;

  @ApiProperty({ nullable: true })
  comment!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class SingleProductReviewResponseDto {
  @ApiProperty({ type: ProductReviewResponseDto })
  data!: ProductReviewResponseDto;
}

export class ProductReviewsPaginationDto {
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

export class ListProductReviewsResponseDto {
  @ApiProperty({ type: [ProductReviewResponseDto] })
  data!: ProductReviewResponseDto[];

  @ApiProperty({ type: ProductReviewsPaginationDto })
  pagination!: ProductReviewsPaginationDto;
}

export class ProductReviewsByOrderResponseDto {
  @ApiProperty({ type: [ProductReviewResponseDto] })
  data!: ProductReviewResponseDto[];
}

export class ProductReviewRatingDto {
  @ApiProperty()
  averageScore!: number;

  @ApiProperty()
  totalReviews!: number;
}

export class ProductReviewRatingResponseDto {
  @ApiProperty({ type: ProductReviewRatingDto })
  data!: ProductReviewRatingDto;
}

export class ReviewSummaryDto {
  @ApiProperty({ description: 'AI-generated summary of the reviews (empty if not enough reviews yet)' })
  summary!: string;

  @ApiProperty()
  reviewsCount!: number;
}

export class ReviewSummaryResponseDto {
  @ApiProperty({ type: ReviewSummaryDto })
  data!: ReviewSummaryDto;
}

export class CreateSellerReviewRequestDto {
  @ApiProperty({ minLength: 1, maxLength: 255 })
  orderId!: string;

  @ApiProperty({ minLength: 1, maxLength: 255 })
  sellerId!: string;

  @ApiProperty({ minimum: 1, maximum: 5 })
  score!: number;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  comment?: string | null;
}

export class SellerReviewResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  orderId!: string;

  @ApiProperty()
  sellerId!: string;

  @ApiProperty()
  buyerProfileId!: string;

  @ApiProperty()
  score!: number;

  @ApiProperty({ nullable: true })
  comment!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class SingleSellerReviewResponseDto {
  @ApiProperty({ type: SellerReviewResponseDto })
  data!: SellerReviewResponseDto;
}

export class SellerReviewsPaginationDto {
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

export class ListSellerReviewsResponseDto {
  @ApiProperty({ type: [SellerReviewResponseDto] })
  data!: SellerReviewResponseDto[];

  @ApiProperty({ type: SellerReviewsPaginationDto })
  pagination!: SellerReviewsPaginationDto;
}

export class SellerReviewsByOrderResponseDto {
  @ApiProperty({ type: [SellerReviewResponseDto] })
  data!: SellerReviewResponseDto[];
}

export class SellerReviewRatingDto {
  @ApiProperty()
  averageScore!: number;

  @ApiProperty()
  totalReviews!: number;
}

export class SellerReviewRatingResponseDto {
  @ApiProperty({ type: SellerReviewRatingDto })
  data!: SellerReviewRatingDto;
}
