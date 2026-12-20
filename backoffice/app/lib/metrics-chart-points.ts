export type MetricsChartPoint = {
  label: string
  value: number
  dayKey: string
}

export type MetricsChartRange = {
  startDate: string
  endDate: string
}

function utcDayKey(d: Date): string {
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function normalizeCountKeyToUtcDay(key: string): string | null {
  const trimmed = key.trim()
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (dateOnly) {
    return `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}`
  }
  const t = Date.parse(trimmed)
  if (!Number.isNaN(t)) {
    return utcDayKey(new Date(t))
  }
  return null
}

function utcDayKeysInRange(startIso: string, endIso: string): string[] {
  const start = new Date(startIso)
  const end = new Date(endIso)
  let cursor = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())
  const endMs = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate())
  const keys: string[] = []

  while (cursor <= endMs) {
    keys.push(utcDayKey(new Date(cursor)))
    cursor += 86_400_000
  }

  return keys
}

function chartLabelForUtcDayKey(dayKey: string, locale: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey)
  if (!m) return dayKey
  const y = Number(m[1])
  const monthIndex = Number(m[2]) - 1
  const day = Number(m[3])
  const local = new Date(y, monthIndex, day)
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(local)
}

/** Cada cuántos puntos mostrar etiqueta en el eje X (el último siempre se muestra). */
export function chartAxisLabelStride(pointCount: number): number {
  if (pointCount <= 7) return 1
  if (pointCount <= 31) return 5
  return 7
}

export function sparseChartAxisLabels(points: MetricsChartPoint[], stride = chartAxisLabelStride(points.length)): string[] {
  const last = points.length - 1
  return points.map((point, index) => (index === last || index % stride === 0 ? point.label : ''))
}

export function formatMetricsChartAxisTick(
  points: MetricsChartPoint[],
  tickValue: string,
  location: 'tick' | 'tooltip',
): string {
  const index = points.findIndex((point) => point.dayKey === tickValue)
  if (index < 0) return tickValue
  const point = points[index]!
  if (location !== 'tick') return point.label
  const stride = chartAxisLabelStride(points.length)
  const last = points.length - 1
  if (index === last || index % stride === 0) return point.label
  return ''
}

/**
 * Serie diaria continua: rellena con cero los días del rango que no vienen en el mapa del gateway.
 */
export function intervalCountsToChartPoints(
  countsByInterval: Record<string, number>,
  locale: string,
  range: MetricsChartRange,
): MetricsChartPoint[] {
  const totals = new Map<string, number>()

  for (const [key, raw] of Object.entries(countsByInterval)) {
    const day = normalizeCountKeyToUtcDay(key)
    if (!day) continue
    const safe = Math.max(0, Math.trunc(raw))
    totals.set(day, (totals.get(day) ?? 0) + safe)
  }

  return utcDayKeysInRange(range.startDate, range.endDate).map((dayKey) => ({
    dayKey,
    label: chartLabelForUtcDayKey(dayKey, locale),
    value: totals.get(dayKey) ?? 0,
  }))
}
