export const BAZAAR_CARTS_UPSTREAM = {
  getMyCart: { method: 'get', path: '/carts/me' },
  clearMyCart: { method: 'delete', path: '/carts/me' },
  addItemToMyCart: { method: 'post', path: '/carts/me/items' },
  updateItemInMyCart: { method: 'put', path: '/carts/me/items/{product_id}' },
  removeItemFromMyCart: { method: 'delete', path: '/carts/me/items/{product_id}' },
} as const;

export type BazaarCartsUpstreamOperation =
  (typeof BAZAAR_CARTS_UPSTREAM)[keyof typeof BAZAAR_CARTS_UPSTREAM];
