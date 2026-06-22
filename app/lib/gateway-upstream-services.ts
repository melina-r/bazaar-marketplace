/**
 * Servicios con probes `livez` / `readyz` expuestos por el gateway (OpenAPI).
 */
export const DASHBOARD_UPSTREAM_SERVICES = [
  'products',
  'profiles',
  'carts',
  'wishlists',
  'orders',
  'reviews',
  'payments',
  'notifications',
] as const

export type DashboardUpstreamServiceId = (typeof DASHBOARD_UPSTREAM_SERVICES)[number]

export function isDashboardUpstreamServiceId(value: string): value is DashboardUpstreamServiceId {
  return (DASHBOARD_UPSTREAM_SERVICES as readonly string[]).includes(value)
}
