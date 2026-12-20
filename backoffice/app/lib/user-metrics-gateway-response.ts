/**
 * Métricas de usuarios admin (`GET /api/admin/metrics/users`).
 * OpenAPI: `UserMetricsResponseDto` con `total_users_overall` y `total_users_by_interval`.
 */

import type { components } from '@/app/lib/gateway/openapi-types'
import type { MetricsChartPoint, MetricsChartRange } from '@/app/lib/metrics-chart-points'
import { intervalCountsToChartPoints } from '@/app/lib/metrics-chart-points'
import { z } from 'zod'

export type GatewayUserMetricsResponse = components['schemas']['UserMetricsResponseDto']

const userMetricsResponseSchema = z.object({
  total_users_overall: z.number(),
  total_users_by_interval: z.record(z.string(), z.number()),
})

export type ParsedUserMetrics = {
  totalUsersOverall: number
  /** Claves tal cual vienen del gateway (p. ej. fechas ISO por bucket). */
  countsByInterval: Record<string, number>
}

export function parseUserMetricsGatewayResponse(json: unknown): ParsedUserMetrics | null {
  const parsed = userMetricsResponseSchema.safeParse(json)
  if (!parsed.success) return null
  return {
    totalUsersOverall: parsed.data.total_users_overall,
    countsByInterval: { ...parsed.data.total_users_by_interval },
  }
}

/** `YYYY-MM-DD` del gateway: calendario local, sin el desfase UTC de `new Date(iso)`. */
function parseIsoDateOnlyLocal(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (!m) return null
  const y = Number(m[1])
  const monthIndex = Number(m[2]) - 1
  const day = Number(m[3])
  if (![y, monthIndex, day].every(Number.isFinite)) return null
  const d = new Date(y, monthIndex, day)
  if (d.getFullYear() !== y || d.getMonth() !== monthIndex || d.getDate() !== day) return null
  return d
}

/** Clave `YYYY-Wnn` (semana ISO) del gateway: ordinal comparable para ordenar. */
function parseIsoWeekKeyOrdinal(key: string): number | null {
  const m = /^(\d{4})-W(\d{1,2})$/i.exec(key.trim())
  if (!m) return null
  const y = Number(m[1])
  const w = Number(m[2])
  if (!Number.isFinite(y) || !Number.isFinite(w) || w < 1 || w > 53) return null
  return y * 100 + w
}

function intervalKeySortValue(key: string): number {
  const local = parseIsoDateOnlyLocal(key)
  if (local) return local.getTime()
  const weekOrd = parseIsoWeekKeyOrdinal(key)
  if (weekOrd !== null) return weekOrd
  const t = Date.parse(key)
  if (!Number.isNaN(t)) return t
  return key.localeCompare('', undefined, { numeric: true })
}

function chartLabelForIntervalKey(key: string, locale: string): string {
  const localDay = parseIsoDateOnlyLocal(key)
  if (localDay !== null) {
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(localDay)
  }
  if (parseIsoWeekKeyOrdinal(key) !== null) {
    return key
  }
  const t = Date.parse(key)
  if (!Number.isNaN(t)) {
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(t))
  }
  return key
}

/**
 * Convierte un mapa `{ claveDeIntervalo: cantidad }` en puntos ordenados cronológicamente.
 * Reutilizable por cualquier métrica con buckets temporales (usuarios, órdenes, …).
 */
export function intervalCountsToBarChartPoints(
  countsByInterval: Record<string, number>,
  locale = 'es-AR',
): { label: string; value: number }[] {
  const entries = Object.entries(countsByInterval)
  if (entries.length === 0) return []

  entries.sort((a, b) => intervalKeySortValue(a[0]) - intervalKeySortValue(b[0]))

  return entries.map(([key, value]) => ({
    label: chartLabelForIntervalKey(key, locale),
    value,
  }))
}

/** Convierte el mapa de intervalos en serie diaria continua para el gráfico de métricas. */
export function userMetricsToChartPoints(
  metrics: ParsedUserMetrics,
  locale: string,
  range: MetricsChartRange,
): MetricsChartPoint[] {
  return intervalCountsToChartPoints(metrics.countsByInterval, locale, range)
}

/** Convierte el mapa de intervalos en puntos sparse (sin rellenar ceros). */
export function userMetricsToBarChartPoints(
  metrics: ParsedUserMetrics,
  locale = 'es-AR',
): { label: string; value: number }[] {
  return intervalCountsToBarChartPoints(metrics.countsByInterval, locale)
}
