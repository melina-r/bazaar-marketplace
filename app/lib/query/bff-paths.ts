import type { DashboardUpstreamServiceId } from '@/app/lib/gateway-upstream-services'

/** Rutas del BFF Next (`app/api/gateway/...`) usadas por el cliente autenticado. */

export const BFF_ADMIN_USERS_LIST = '/api/gateway/admin/users' as const
export const BFF_ADMIN_PRODUCTS_LIST = '/api/gateway/admin/products' as const

/** Detalle admin de un producto (proxea a `GET /api/admin/products/{id}` upstream). */
export function bffAdminProductDetailPath(productId: string): string {
  return `/api/gateway/admin/products/${encodeURIComponent(productId)}`
}

/** Historial de estados de un producto (proxea a `GET /api/admin/products/{id}/status-history`). */
export function bffAdminProductStatusHistoryPath(productId: string): string {
  return `/api/gateway/admin/products/${encodeURIComponent(productId)}/status-history`
}
export const BFF_ADMIN_USER_PROFILES_LIST = '/api/gateway/admin/user-profiles' as const

/** Perfil del usuario autenticado (proxea a `GET /api/user-profiles/me`). */
export const BFF_USER_PROFILE_ME = '/api/gateway/user-profiles/me' as const

/** Update del perfil propio (proxea a `PUT /api/user-profiles/{id}`, multipart). */
export function bffUserProfileUpdatePath(userProfileId: number | string): string {
  return `/api/gateway/user-profiles/${encodeURIComponent(String(userProfileId))}`
}

/** Detalle de un perfil (`GET /api/user-profiles/{user_profile_id}` upstream). */
export function bffAdminUserProfileDetailPath(userProfileId: number | string): string {
  return `/api/gateway/admin/user-profiles/${encodeURIComponent(String(userProfileId))}`
}

/** Métricas agregadas de usuarios (proxea a `GET /api/admin/metrics/users`). */
export function bffAdminUserMetricsPath(params: {
  startDate: string
  endDate: string
  interval: 'daily' | 'weekly' | 'monthly' | 'yearly'
}): string {
  const qs = new URLSearchParams({
    startDate: params.startDate,
    endDate: params.endDate,
    interval: params.interval,
  })
  return `/api/gateway/admin/metrics/users?${qs.toString()}`
}

/** Métricas agregadas de órdenes (proxea a `GET /api/admin/metrics/orders`). */
export function bffAdminOrderMetricsPath(params: {
  startDate: string
  endDate: string
  interval: 'daily' | 'weekly' | 'monthly' | 'yearly'
}): string {
  const qs = new URLSearchParams({
    startDate: params.startDate,
    endDate: params.endDate,
    interval: params.interval,
  })
  return `/api/gateway/admin/metrics/orders?${qs.toString()}`
}

/** Ranking de productos más vendidos (proxea a `GET /api/admin/metrics/top-products`). */
export function bffAdminTopProductsMetricsPath(params: {
  startDate: string
  endDate: string
  page?: number
  pageSize?: number
}): string {
  const qs = new URLSearchParams({
    startDate: params.startDate,
    endDate: params.endDate,
    page: String(params.page ?? 1),
    pageSize: String(params.pageSize ?? 10),
  })
  return `/api/gateway/admin/metrics/top-products?${qs.toString()}`
}

/** Bloqueo administrativo de vendedor (proxea a `POST /api/admin/sellers/{id}/block`). */
export function bffAdminSellerBlockPath(sellerId: string): string {
  return `/api/gateway/admin/sellers/${encodeURIComponent(sellerId)}/block`
}

/** Activación administrativa de vendedor (proxea a `POST /api/admin/sellers/{id}/activate`). */
export function bffAdminSellerActivatePath(sellerId: string): string {
  return `/api/gateway/admin/sellers/${encodeURIComponent(sellerId)}/activate`
}

/** Bloqueo administrativo de un perfil (proxea a `POST /api/admin/user-profiles/{id}/block`). */
export function bffAdminUserProfileBlockPath(userProfileId: number | string, userId: string): string {
  return `/api/gateway/admin/user-profiles/${encodeURIComponent(String(userProfileId))}/block/?userId=${encodeURIComponent(userId)}`
}

/** Activación administrativa de un perfil (proxea a `POST /api/admin/user-profiles/{id}/activate`). */
export function bffAdminUserProfileActivatePath(userProfileId: number | string, userId: string): string {
  return `/api/gateway/admin/user-profiles/${encodeURIComponent(String(userProfileId))}/activate/?userId=${encodeURIComponent(userId)}`
}

export const BFF_ADMIN_ORDERS_LIST = '/api/gateway/admin/orders' as const

/** Detalle admin de una orden (proxea a `GET /api/admin/orders/{order_id}` upstream). */
export function bffAdminOrderDetailPath(orderId: string): string {
  return `/api/gateway/admin/orders/${encodeURIComponent(orderId)}`
}

/** Historial de transiciones de una orden (proxea a `GET /api/admin/orders/{order_id}/history`). */
export function bffAdminOrderHistoryPath(orderId: string): string {
  return `/api/gateway/admin/orders/${encodeURIComponent(orderId)}/history`
}

/** Health del gateway (mismo origen; el Route Handler proxea a `GET /health` upstream). */
export const BFF_GATEWAY_HEALTH = '/api/gateway/health' as const

/** Readiness del microservicio (proxea a `GET .../readyz` upstream). */
export function bffGatewayAdminReadyzPath(service: DashboardUpstreamServiceId): string {
  return `/api/gateway/admin/health/${service}/readyz`
}
