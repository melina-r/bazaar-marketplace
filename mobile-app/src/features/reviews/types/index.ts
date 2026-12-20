export type ProductReview = {
  id: number;
  orderId: string;
  productId: string;
  buyerProfileId: string;
  score: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductReviewsPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type ListProductReviewsResponse = {
  data: ProductReview[];
  pagination: ProductReviewsPagination;
};

export type ProductReviewRating = {
  averageScore: number;
  totalReviews: number;
};

export type ProductReviewsByOrderResponse = {
  data: ProductReview[];
};

// AI-generated review summary (same shape for products and sellers).
// `summary` is an empty string when there are not enough reviews yet.
export type ReviewSummary = {
  summary: string;
  reviewsCount: number;
};

// ── Review creation ──
// The author (buyer) is resolved server-side by the gateway from the auth token,
// so it is never part of the request body.

export type CreateProductReviewInput = {
  orderId: string;
  productId: string;
  score: number;
  comment: string | null;
};

export type SellerReview = {
  id: number;
  orderId: string;
  sellerId: string;
  buyerProfileId: string;
  score: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SellerReviewsPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type ListSellerReviewsResponse = {
  data: SellerReview[];
  pagination: SellerReviewsPagination;
};

export type SellerReviewRating = {
  averageScore: number;
  totalReviews: number;
};

export type SellerReviewsByOrderResponse = {
  data: SellerReview[];
};

export type CreateSellerReviewInput = {
  orderId: string;
  sellerId: string;
  score: number;
  comment: string | null;
};
