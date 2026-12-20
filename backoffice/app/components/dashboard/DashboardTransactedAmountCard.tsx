'use client'

import PaymentsRounded from '@mui/icons-material/PaymentsRounded'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { useDashboardAllTimeOrderMetrics } from '@/app/components/dashboard/use-dashboard-order-metrics'
import { useTranslations } from '@/app/i18n/use-translations'
import {
  formatOrderMetricsAmount,
  orderMetricsTotalTransactedAmount,
} from '@/app/lib/order-metrics-gateway-response'

export function DashboardTransactedAmountCard() {
  const { t, intlLocale } = useTranslations()
  const query = useDashboardAllTimeOrderMetrics()

  const value = query.isSuccess && query.data
    ? formatOrderMetricsAmount(orderMetricsTotalTransactedAmount(query.data), intlLocale)
    : query.isPending
      ? '…'
      : '—'
  const supportingText = query.isError || query.data === null
    ? t('dashboard.transactedAmount.loadError')
    : query.isSuccess
      ? t('dashboard.transactedAmount.supportingText')
      : undefined

  return (
    <DashboardMetricCard
      title={t('dashboard.transactedAmount.title')}
      value={value}
      supportingText={supportingText}
      icon={<PaymentsRounded />}
      accent="primary"
    />
  )
}
