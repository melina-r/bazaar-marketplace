export const adminQueryKeys = {
  users: (endpoint: string) => ['admin', 'users', endpoint] as const,
  products: (endpoint: string) => ['admin', 'products', endpoint] as const,
  productDetail: (productId: string) => ['admin', 'product-detail', productId] as const,
  userProfiles: (endpoint: string) => ['admin', 'user-profiles', endpoint] as const,
  userProfileDetail: (userProfileId: string) => ['admin', 'user-profile-detail', userProfileId] as const,
  /** Probe BFF (`/api/gateway/health` o `readyz` por servicio) — una clave por tarjeta del dashboard. */
  dashboardMicroserviceProbe: (
    probeKey: 'gateway' | 'products' | 'profiles' | 'carts' | 'wishlists',
  ) => ['admin', 'dashboard', 'microservice-probe', probeKey] as const,
}
