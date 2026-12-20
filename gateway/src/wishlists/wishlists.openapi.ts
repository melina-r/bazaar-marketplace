export const BAZAAR_WISHLISTS_UPSTREAM = {
  getMyWishlist: { method: 'get', path: '/wishlists/me' },
  getMyWishlistItems: { method: 'get', path: '/wishlists/me/items' },
  addItemToMyWishlist: { method: 'post', path: '/wishlists/me/items' },
  removeItemFromMyWishlist: { method: 'delete', path: '/wishlists/me/items/{product_id}' },
} as const;

export type BazaarWishlistsUpstreamOperation =
  (typeof BAZAAR_WISHLISTS_UPSTREAM)[keyof typeof BAZAAR_WISHLISTS_UPSTREAM];
