import type { MetricsPeriodId } from '@/app/components/metricas/MetricsToolbar'

export type { MetricsPeriodId }

export type UserMetricsInterval = 'daily' | 'weekly' | 'monthly' | 'yearly'

export type UserMetricsQueryParams = {
  startDate: string
  endDate: string
  interval: UserMetricsInterval
}

/** Deriva `startDate` / `endDate` / `interval` para `GET /api/admin/metrics/users` según el período del toolbar. */
export function userMetricsParamsForPeriod(period: MetricsPeriodId, now = new Date()): UserMetricsQueryParams {
  const end = new Date(now)
  end.setUTCHours(23, 59, 59, 999)

  const start = new Date(now)
  start.setUTCHours(0, 0, 0, 0)

  if (period === '7d') {
    start.setUTCDate(start.getUTCDate() - 6)
    return { startDate: start.toISOString(), endDate: end.toISOString(), interval: 'daily' }
  }
  if (period === '30d') {
    start.setUTCDate(start.getUTCDate() - 29)
    return { startDate: start.toISOString(), endDate: end.toISOString(), interval: 'daily' }
  }
  start.setUTCDate(start.getUTCDate() - 89)
  return { startDate: start.toISOString(), endDate: end.toISOString(), interval: 'daily' }
}
