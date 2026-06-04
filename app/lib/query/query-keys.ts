export const adminQueryKeys = {
  users: (endpoint: string) => ['admin', 'users', endpoint] as const,
  products: (endpoint: string) => ['admin', 'products', endpoint] as const,
  orders: (endpoint: string) => ['admin', 'orders', endpoint] as const,
  orderDetail: (orderId: string) => ['admin', 'order-detail', orderId] as const,
  orderHistory: (orderId: string) => ['admin', 'order-history', orderId] as const,
  productDetail: (productId: string) => ['admin', 'product-detail', productId] as const,
  productStatusHistory: (productId: string) => ['admin', 'product-status-history', productId] as const,
  userProfiles: (endpoint: string) => ['admin', 'user-profiles', endpoint] as const,
  userProfileDetail: (userProfileId: string) => ['admin', 'user-profile-detail', userProfileId] as const,
  /** Perfil del usuario autenticado (`GET /api/user-profiles/me`). */
  myProfile: () => ['profile', 'me'] as const,
  sellerProfileResolved: (sellerId: string) => ['admin', 'seller-profile-resolved', sellerId] as const,
  sellerProfilesResolved: (lookupKey: string) => ['admin', 'seller-profiles-resolved', lookupKey] as const,
  /** Probe BFF (`/api/gateway/health` o `readyz` por servicio) — una clave por tarjeta del dashboard. */
  dashboardMicroserviceProbe: (
    probeKey: 'gateway' | 'products' | 'profiles' | 'carts' | 'wishlists' | 'payments' | 'orders',
  ) => ['admin', 'dashboard', 'microservice-probe', probeKey] as const,
}
