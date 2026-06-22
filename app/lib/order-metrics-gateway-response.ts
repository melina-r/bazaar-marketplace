/**
 * Métricas de órdenes admin (`GET /api/admin/metrics/orders`).
 * OpenAPI: `OrderMetricsResponseDto` con `totalOrdersOverall`, `ordersByStatus`, `ordersByInterval`,
 * `amountTransactedByInterval` (camelCase).
 */

import { z } from 'zod'

import type { components } from '@/app/lib/gateway/openapi-types'
import { normalizeOrderStatusKey } from '@/app/lib/orders/order-status-api'
import {
  intervalCountsToChartPoints,
  type MetricsChartPoint,
  type MetricsChartRange,
} from '@/app/lib/metrics-chart-points'
import { formatMarketplaceAmount } from '@/app/lib/marketplace-currency'
import { intervalCountsToBarChartPoints } from '@/app/lib/user-metrics-gateway-response'

export type GatewayOrderMetricsResponse = components['schemas']['OrderMetricsResponseDto']

const orderMetricsResponseSchema = z.object({
  totalOrdersOverall: z.number(),
  ordersByStatus: z.record(z.string(), z.number()).optional(),
  ordersByInterval: z.record(z.string(), z.number()).optional(),
  amountTransactedByInterval: z.record(z.string(), z.coerce.number()).optional(),
})

export type ParsedOrderMetrics = {
  totalOrdersOverall: number
  countsByStatus: Record<string, number>
  countsByInterval: Record<string, number>
  amountsByInterval: Record<string, number>
}

export function parseOrderMetricsGatewayResponse(json: unknown): ParsedOrderMetrics | null {
  const parsed = orderMetricsResponseSchema.safeParse(json)
  if (!parsed.success) return null
  return {
    totalOrdersOverall: parsed.data.totalOrdersOverall,
    countsByStatus: { ...(parsed.data.ordersByStatus ?? {}) },
    countsByInterval: { ...(parsed.data.ordersByInterval ?? {}) },
    amountsByInterval: { ...(parsed.data.amountTransactedByInterval ?? {}) },
  }
}

export function orderMetricsTotalTransactedAmount(metrics: ParsedOrderMetrics): number {
  return Object.values(metrics.amountsByInterval).reduce((acc, value) => acc + Math.max(0, value), 0)
}

export function formatOrderMetricsAmount(amount: number, locale: string): string {
  return formatMarketplaceAmount(amount, locale)
}

export type OrdersStatusSlice = { label: string; percent: number; count: number; statusKey: string }

/**
 * Convierte el mapa `{ estado: cantidad }` en slices con porcentaje.
 * Solo incluye estados con cantidad > 0; agrupa aliases legacy (`paid` → `confirmed`, etc.).
 */
export function orderMetricsToStatusSlices(
  metrics: ParsedOrderMetrics,
  translateStatus: (status: string) => string,
): OrdersStatusSlice[] {
  const aggregated = new Map<string, { sampleKey: string; count: number }>()

  for (const [status, count] of Object.entries(metrics.countsByStatus ?? {})) {
    const safeCount = Math.max(0, Math.trunc(count))
    if (safeCount <= 0) continue

    const slug = normalizeOrderStatusKey(status) ?? status.trim().toLowerCase()
    const existing = aggregated.get(slug)
    if (existing) {
      existing.count += safeCount
    } else {
      aggregated.set(slug, { sampleKey: status, count: safeCount })
    }
  }

  if (aggregated.size === 0) return []

  const total = [...aggregated.values()].reduce((acc, entry) => acc + entry.count, 0) || 1

  return [...aggregated.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .map(([, entry]) => ({
      label: translateStatus(entry.sampleKey),
      statusKey: entry.sampleKey,
      count: entry.count,
      percent: (100 * entry.count) / total,
    }))
}

/** Convierte buckets temporales en puntos diarios continuos para el gráfico de métricas. */
export function orderMetricsToChartPoints(
  metrics: ParsedOrderMetrics,
  locale = 'es-AR',
  range: MetricsChartRange,
): MetricsChartPoint[] {
  return intervalCountsToChartPoints(metrics.countsByInterval, locale, range)
}

export function orderMetricsAmountToChartPoints(
  metrics: ParsedOrderMetrics,
  locale = 'es-AR',
  range: MetricsChartRange,
): MetricsChartPoint[] {
  return intervalCountsToChartPoints(metrics.amountsByInterval, locale, range)
}

export function orderMetricsToBarChartPoints(
  metrics: ParsedOrderMetrics,
  locale = 'es-AR',
): { label: string; value: number }[] {
  return intervalCountsToBarChartPoints(metrics.countsByInterval, locale)
}
