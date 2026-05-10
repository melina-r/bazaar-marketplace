import type { DashboardUpstreamServiceId } from '@/app/lib/gateway-upstream-services'

/** Rutas del BFF Next (`app/api/gateway/...`) usadas por el cliente autenticado. */

export const BFF_ADMIN_USERS_LIST = '/api/gateway/admin/users' as const
export const BFF_ADMIN_PRODUCTS_LIST = '/api/gateway/admin/products' as const

/** Detalle admin de un producto (proxea a `GET /api/admin/products/{id}` upstream). */
export function bffAdminProductDetailPath(productId: string): string {
  return `/api/gateway/admin/products/${encodeURIComponent(productId)}`
}
export const BFF_ADMIN_USER_PROFILES_LIST = '/api/gateway/admin/user-profiles' as const

/** Health del gateway (mismo origen; el Route Handler proxea a `GET /health` upstream). */
export const BFF_GATEWAY_HEALTH = '/api/gateway/health' as const

/** Readiness del microservicio (proxea a `GET .../readyz` upstream). */
export function bffGatewayAdminReadyzPath(service: DashboardUpstreamServiceId): string {
  return `/api/gateway/admin/health/${service}/readyz`
}
