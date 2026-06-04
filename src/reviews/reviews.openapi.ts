export const BAZAAR_REVIEWS_UPSTREAM = {
  createProductReview: { method: 'post', path: '/product-reviews' },
  listProductReviews: { method: 'get', path: '/product-reviews/{product_id}' },
  getProductReviewRating: { method: 'get', path: '/product-reviews/{product_id}/rating' },
  createSellerReview: { method: 'post', path: '/seller-reviews' },
  listSellerReviews: { method: 'get', path: '/seller-reviews/{seller_id}' },
  getSellerReviewRating: { method: 'get', path: '/seller-reviews/{seller_id}/rating' },
} as const;

export type BazaarReviewsUpstreamOperation =
  (typeof BAZAAR_REVIEWS_UPSTREAM)[keyof typeof BAZAAR_REVIEWS_UPSTREAM];
