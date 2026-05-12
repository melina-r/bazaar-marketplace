/**
 * Servicios con probes `livez` / `readyz` expuestos por el gateway (OpenAPI).
 *
 * Nota: `wishlists` aún no está en la enum del OpenAPI para
 * `/api/admin/health/{service}/{probe}`. Lo incluimos para tener visibilidad
 * en el dashboard; si el gateway no soporta el probe todavía, la tarjeta
 * aparecerá como "sin respuesta" hasta que se agregue upstream.
 */
export const DASHBOARD_UPSTREAM_SERVICES = ['products', 'profiles', 'carts', 'wishlists'] as const

export type DashboardUpstreamServiceId = (typeof DASHBOARD_UPSTREAM_SERVICES)[number]

export function isDashboardUpstreamServiceId(value: string): value is DashboardUpstreamServiceId {
  return (DASHBOARD_UPSTREAM_SERVICES as readonly string[]).includes(value)
}
