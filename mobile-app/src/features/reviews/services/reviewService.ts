import { api } from '../../../services/api';
import { requireAuthToken } from '../../../services/requireAuthToken';
import {
  CreateProductReviewInput,
  CreateSellerReviewInput,
  ListProductReviewsResponse,
  ListSellerReviewsResponse,
  ProductReview,
  ProductReviewRating,
  ProductReviewsByOrderResponse,
  ReviewSummary,
  SellerReview,
  SellerReviewRating,
  SellerReviewsByOrderResponse,
} from '../types';

type ProductReviewRatingResponse = {
  data: ProductReviewRating;
};

type SellerReviewRatingResponse = {
  data: SellerReviewRating;
};

type ReviewSummaryResponse = {
  data: ReviewSummary;
};

export const listProductReviews = async (
  productId: string,
  page = 1,
  pageSize = 20,
): Promise<ListProductReviewsResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  return api.get<ListProductReviewsResponse>(
    `/api/product-reviews/${productId}?${params.toString()}`,
  );
};

export const getProductReviewRating = async (
  productId: string,
): Promise<ProductReviewRating> => {
  const response = await api.get<ProductReviewRatingResponse>(
    `/api/product-reviews/${productId}/rating`,
  );
  return response.data;
};

// Public AI-generated summary of a product's reviews. No auth required.
export const getProductReviewSummary = async (
  productId: string,
): Promise<ReviewSummary> => {
  const response = await api.get<ReviewSummaryResponse>(
    `/api/product-reviews/${productId}/summary`,
  );
  return response.data;
};

// Returns the authenticated buyer's own reviews for an order. The buyer is
// resolved server-side from the auth token, so only the order id is needed.
export const getMyProductReviewsForOrder = async (
  orderId: string,
): Promise<ProductReview[]> => {
  const token = await requireAuthToken();
  const response = await api.get<ProductReviewsByOrderResponse>(
    `/api/product-reviews/by-order/${orderId}`,
    { authToken: token },
  );
  return response.data;
};

export const getMySellerReviewsForOrder = async (
  orderId: string,
): Promise<SellerReview[]> => {
  const token = await requireAuthToken();
  const response = await api.get<SellerReviewsByOrderResponse>(
    `/api/seller-reviews/by-order/${orderId}`,
    { authToken: token },
  );
  return response.data;
};

export const createProductReview = async (
  input: CreateProductReviewInput,
): Promise<ProductReview> => {
  const token = await requireAuthToken();
  const response = await api.post<{ data: ProductReview }>('/api/product-reviews', input, {
    authToken: token,
  });
  return response.data;
};

export const listSellerReviews = async (
  sellerId: string,
  page = 1,
  pageSize = 20,
): Promise<ListSellerReviewsResponse> => {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  return api.get<ListSellerReviewsResponse>(
    `/api/seller-reviews/${sellerId}?${params.toString()}`,
  );
};

export const getSellerReviewRating = async (
  sellerId: string,
): Promise<SellerReviewRating> => {
  const response = await api.get<SellerReviewRatingResponse>(
    `/api/seller-reviews/${sellerId}/rating`,
  );
  return response.data;
};

// Public AI-generated summary of a seller's reviews. No auth required.
export const getSellerReviewSummary = async (
  sellerId: string,
): Promise<ReviewSummary> => {
  const response = await api.get<ReviewSummaryResponse>(
    `/api/seller-reviews/${sellerId}/summary`,
  );
  return response.data;
};

export const createSellerReview = async (
  input: CreateSellerReviewInput,
): Promise<SellerReview> => {
  const token = await requireAuthToken();
  const response = await api.post<{ data: SellerReview }>('/api/seller-reviews', input, {
    authToken: token,
  });
  return response.data;
};
