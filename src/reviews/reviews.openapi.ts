export const BAZAAR_REVIEWS_UPSTREAM = {
  createProductReview: { method: 'post', path: '/product-reviews' },
  listProductReviews: { method: 'get', path: '/product-reviews/{product_id}' },
  getProductReviewRating: { method: 'get', path: '/product-reviews/{product_id}/rating' },
  listMyProductReviewsForOrder: { method: 'get', path: '/product-reviews/by-order/{order_id}' },
  createSellerReview: { method: 'post', path: '/seller-reviews' },
  listSellerReviews: { method: 'get', path: '/seller-reviews/{seller_id}' },
  getSellerReviewRating: { method: 'get', path: '/seller-reviews/{seller_id}/rating' },
  listMySellerReviewsForOrder: { method: 'get', path: '/seller-reviews/by-order/{order_id}' },
} as const;

export type BazaarReviewsUpstreamOperation =
  (typeof BAZAAR_REVIEWS_UPSTREAM)[keyof typeof BAZAAR_REVIEWS_UPSTREAM];
