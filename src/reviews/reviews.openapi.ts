export const BAZAAR_REVIEWS_UPSTREAM = {
  createProductReview: { method: 'post', path: '/product-reviews' },
  listProductReviews: { method: 'get', path: '/product-reviews/{product_id}' },
  getProductReviewRating: { method: 'get', path: '/product-reviews/{product_id}/rating' },
} as const;

export type BazaarReviewsUpstreamOperation =
  (typeof BAZAAR_REVIEWS_UPSTREAM)[keyof typeof BAZAAR_REVIEWS_UPSTREAM];
