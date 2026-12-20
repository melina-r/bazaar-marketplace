type UpstreamHttpMethod = 'get' | 'post' | 'put' | 'delete';

type UpstreamOperation = Readonly<{
  method: UpstreamHttpMethod;
  path: string;
}>;

/**
 * Rutas y verbos HTTP que el gateway usa contra bazaar-products.
 * Tipado explícito (sin solo `as const`) para que typescript-eslint resuelva bien `.path` / `.method`.
 */
export type BazaarProductsUpstreamRoutes = Readonly<{
  getCatalog: UpstreamOperation;
  getSellerListings: UpstreamOperation;
  getProductsByIds: UpstreamOperation;
  getMyProducts: UpstreamOperation;
  getProduct: UpstreamOperation;
  createProduct: UpstreamOperation;
  updateProduct: UpstreamOperation;
  adminListProducts: UpstreamOperation;
  adminGetProduct: UpstreamOperation;
  adminUpdateProduct: UpstreamOperation;
  adminGetProductStatusHistory: UpstreamOperation;
  internalBlockSeller: UpstreamOperation;
  internalActivateSeller: UpstreamOperation;
}>;

export const BAZAAR_PRODUCTS_UPSTREAM: BazaarProductsUpstreamRoutes = {
  getCatalog: { method: 'get', path: '/catalog' },
  getSellerListings: { method: 'get', path: '/products/seller/{seller_id}' },
  getProductsByIds: { method: 'get', path: '/products' },
  getMyProducts: { method: 'get', path: '/products/me' },
  getProduct: { method: 'get', path: '/products/{product_id}' },
  createProduct: { method: 'post', path: '/products' },
  updateProduct: { method: 'put', path: '/products/{product_id}' },
  adminListProducts: { method: 'get', path: '/admin/products' },
  adminGetProduct: { method: 'get', path: '/admin/products/{product_id}' },
  adminUpdateProduct: { method: 'put', path: '/admin/products/{product_id}' },
  adminGetProductStatusHistory: {
    method: 'get',
    path: '/admin/products/{product_id}/status-history',
  },
  internalBlockSeller: { method: 'post', path: '/internal/user-profiles/{seller_id}/block' },
  internalActivateSeller: { method: 'post', path: '/internal/user-profiles/{seller_id}/activate' },
};

export type BazaarProductsUpstreamOperation =
  BazaarProductsUpstreamRoutes[keyof BazaarProductsUpstreamRoutes];
