import type { MetricsPeriodId } from '@/app/lib/metrics-user-query'

export type MetricsChartKind = 'bar' | 'area'

export function metricsChartKindForPeriod(period: MetricsPeriodId): MetricsChartKind {
  return period === '7d' ? 'bar' : 'area'
}
