/**
 * Métricas de órdenes admin (`GET /api/admin/metrics/orders`).
 * OpenAPI: `OrderMetricsResponseDto` con `totalOrdersOverall`, `ordersByStatus`, `ordersByInterval` (camelCase).
 */

import { z } from 'zod'

import type { components } from '@/app/lib/gateway/openapi-types'
import { intervalCountsToBarChartPoints } from '@/app/lib/user-metrics-gateway-response'

export type GatewayOrderMetricsResponse = components['schemas']['OrderMetricsResponseDto']

const orderMetricsResponseSchema = z.object({
  totalOrdersOverall: z.number(),
  ordersByStatus: z.record(z.string(), z.number()),
  ordersByInterval: z.record(z.string(), z.number()),
})

export type ParsedOrderMetrics = {
  totalOrdersOverall: number
  countsByStatus: Record<string, number>
  countsByInterval: Record<string, number>
}

export function parseOrderMetricsGatewayResponse(json: unknown): ParsedOrderMetrics | null {
  const parsed = orderMetricsResponseSchema.safeParse(json)
  if (!parsed.success) return null
  return {
    totalOrdersOverall: parsed.data.totalOrdersOverall,
    countsByStatus: { ...parsed.data.ordersByStatus },
    countsByInterval: { ...parsed.data.ordersByInterval },
  }
}

export type OrdersStatusSlice = { label: string; percent: number }

/**
 * Convierte el mapa `{ estado: cantidad }` en slices con porcentaje, ordenados desc por cantidad.
 * `translateStatus` mapea la clave cruda (`pending`, `paid`, …) a una etiqueta legible.
 */
export function orderMetricsToStatusSlices(
  metrics: ParsedOrderMetrics,
  translateStatus: (status: string) => string,
): OrdersStatusSlice[] {
  const entries = Object.entries(metrics.countsByStatus)
  if (entries.length === 0) return []

  const total = entries.reduce((acc, [, count]) => acc + Math.max(0, count), 0) || 1

  return entries
    .sort((a, b) => b[1] - a[1])
    .map(([status, count]) => ({
      label: translateStatus(status),
      percent: (100 * Math.max(0, count)) / total,
    }))
}

/** Reutiliza la conversión de buckets temporales (misma lógica que métricas de usuarios). */
export function orderMetricsToBarChartPoints(
  metrics: ParsedOrderMetrics,
  locale = 'es-AR',
): { label: string; value: number }[] {
  return intervalCountsToBarChartPoints(metrics.countsByInterval, locale)
}
