import { Injectable } from '@nestjs/common';
import { UpstreamHttp, UpstreamHttpFactory } from '../common/upstream/upstream-http.service';
import { ROLE, type Role } from '../auth/roles';
import { BAZAAR_REVIEWS_UPSTREAM } from './reviews.openapi';
import type {
  CreateProductReviewRequestDto,
  CreateSellerReviewRequestDto,
  ListProductReviewsResponseDto,
  ListSellerReviewsResponseDto,
  ProductReviewRatingResponseDto,
  ProductReviewsByOrderResponseDto,
  ReviewSummaryResponseDto,
  SellerReviewRatingResponseDto,
  SellerReviewsByOrderResponseDto,
  SingleProductReviewResponseDto,
  SingleSellerReviewResponseDto,
} from './dto';

export type ListProductReviewsQuery = {
  page?: number;
  pageSize?: number;
};

export type ListSellerReviewsQuery = {
  page?: number;
  pageSize?: number;
};

@Injectable()
export class ReviewsClient {
  private readonly upstream: UpstreamHttp;

  constructor(factory: UpstreamHttpFactory) {
    this.upstream = factory.forUpstream('REVIEWS_UPSTREAM_URL', 'REVIEWS_AUDIENCE');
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

  createProductReview(
    userId: string,
    profileId: number,
    role: Role | undefined,
    body: CreateProductReviewRequestDto,
  ): Promise<SingleProductReviewResponseDto> {
    return this.upstream.post<SingleProductReviewResponseDto>(
      BAZAAR_REVIEWS_UPSTREAM.createProductReview.path,
      body,
      this.identity(userId, profileId, role),
    );
  }

  listProductReviews(
    productId: string,
    query: ListProductReviewsQuery,
  ): Promise<ListProductReviewsResponseDto> {
    const search = new URLSearchParams();
    if (query.page !== undefined) search.set('page', String(query.page));
    if (query.pageSize !== undefined) search.set('pageSize', String(query.pageSize));
    const qs = search.toString();
    const basePath = this.upstream.buildPath(BAZAAR_REVIEWS_UPSTREAM.listProductReviews.path, {
      product_id: productId,
    });
    const path = qs ? `${basePath}?${qs}` : basePath;
    return this.upstream.get<ListProductReviewsResponseDto>(path);
  }

  getProductReviewRating(productId: string): Promise<ProductReviewRatingResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_REVIEWS_UPSTREAM.getProductReviewRating.path, {
      product_id: productId,
    });
    return this.upstream.get<ProductReviewRatingResponseDto>(path);
  }

  getProductReviewSummary(productId: string): Promise<ReviewSummaryResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_REVIEWS_UPSTREAM.getProductReviewSummary.path, {
      product_id: productId,
    });
    return this.upstream.get<ReviewSummaryResponseDto>(path);
  }

  listMyProductReviewsForOrder(
    userId: string,
    profileId: number,
    role: Role | undefined,
    orderId: string,
  ): Promise<ProductReviewsByOrderResponseDto> {
    const path = this.upstream.buildPath(
      BAZAAR_REVIEWS_UPSTREAM.listMyProductReviewsForOrder.path,
      { order_id: orderId },
    );
    return this.upstream.get<ProductReviewsByOrderResponseDto>(
      path,
      this.identity(userId, profileId, role),
    );
  }

  createSellerReview(
    userId: string,
    profileId: number,
    role: Role | undefined,
    body: CreateSellerReviewRequestDto,
  ): Promise<SingleSellerReviewResponseDto> {
    return this.upstream.post<SingleSellerReviewResponseDto>(
      BAZAAR_REVIEWS_UPSTREAM.createSellerReview.path,
      body,
      this.identity(userId, profileId, role),
    );
  }

  listSellerReviews(
    sellerId: string,
    query: ListSellerReviewsQuery,
  ): Promise<ListSellerReviewsResponseDto> {
    const search = new URLSearchParams();
    if (query.page !== undefined) search.set('page', String(query.page));
    if (query.pageSize !== undefined) search.set('pageSize', String(query.pageSize));
    const qs = search.toString();
    const basePath = this.upstream.buildPath(BAZAAR_REVIEWS_UPSTREAM.listSellerReviews.path, {
      seller_id: sellerId,
    });
    const path = qs ? `${basePath}?${qs}` : basePath;
    return this.upstream.get<ListSellerReviewsResponseDto>(path);
  }

  getSellerReviewRating(sellerId: string): Promise<SellerReviewRatingResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_REVIEWS_UPSTREAM.getSellerReviewRating.path, {
      seller_id: sellerId,
    });
    return this.upstream.get<SellerReviewRatingResponseDto>(path);
  }

  getSellerReviewSummary(sellerId: string): Promise<ReviewSummaryResponseDto> {
    const path = this.upstream.buildPath(BAZAAR_REVIEWS_UPSTREAM.getSellerReviewSummary.path, {
      seller_id: sellerId,
    });
    return this.upstream.get<ReviewSummaryResponseDto>(path);
  }

  listMySellerReviewsForOrder(
    userId: string,
    profileId: number,
    role: Role | undefined,
    orderId: string,
  ): Promise<SellerReviewsByOrderResponseDto> {
    const path = this.upstream.buildPath(
      BAZAAR_REVIEWS_UPSTREAM.listMySellerReviewsForOrder.path,
      { order_id: orderId },
    );
    return this.upstream.get<SellerReviewsByOrderResponseDto>(
      path,
      this.identity(userId, profileId, role),
    );
  }
}
