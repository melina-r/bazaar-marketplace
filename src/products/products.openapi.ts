export const BAZAAR_PRODUCTS_UPSTREAM = {
  getCatalog: { method: 'get', path: '/catalog' },
  getMyProducts: { method: 'get', path: '/products/me' },
  getProduct: { method: 'get', path: '/products/{product_id}' },
  createProduct: { method: 'post', path: '/products' },
  updateProduct: { method: 'put', path: '/products/{product_id}' },
} as const;

export type BazaarProductsUpstreamOperation =
  (typeof BAZAAR_PRODUCTS_UPSTREAM)[keyof typeof BAZAAR_PRODUCTS_UPSTREAM];
