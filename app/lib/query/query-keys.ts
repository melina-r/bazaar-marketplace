export const adminQueryKeys = {
  users: (endpoint: string) => ['admin', 'users', endpoint] as const,
  products: (endpoint: string) => ['admin', 'products', endpoint] as const,
  userProfiles: (endpoint: string) => ['admin', 'user-profiles', endpoint] as const,
}
