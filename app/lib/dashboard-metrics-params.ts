import type { MetricsPeriodId } from '@/app/components/metricas/MetricsToolbar'
import { userMetricsParamsForPeriod, type UserMetricsQueryParams } from '@/app/lib/metrics-user-query'

export const DASHBOARD_METRICS_PERIOD: MetricsPeriodId = '7d'

export function dashboardMetricsParams(now = new Date()): UserMetricsQueryParams {
  return userMetricsParamsForPeriod(DASHBOARD_METRICS_PERIOD, now)
}

/** Rango amplio para el KPI de monto transaccionado histórico en el dashboard. */
export function dashboardAllTimeOrderMetricsParams(now = new Date()): UserMetricsQueryParams {
  const end = new Date(now)
  end.setUTCHours(23, 59, 59, 999)

  const start = new Date(now)
  start.setUTCFullYear(start.getUTCFullYear() - 10)
  start.setUTCMonth(0, 1)
  start.setUTCHours(0, 0, 0, 0)

  return {
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    interval: 'yearly',
  }
}
