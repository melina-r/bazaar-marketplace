'use client'

import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { useAdminTotal } from '@/app/components/dashboard/use-admin-total'
import { useTranslations } from '@/app/i18n/use-translations'
import { parseOrdersGatewayResponse } from '@/app/lib/orders-gateway-response'
import { BFF_ADMIN_ORDERS_LIST } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

const listEndpoint = `${BFF_ADMIN_ORDERS_LIST}?page=1&pageSize=1`

export function DashboardOrderTotalCard() {
  const { t, intlLocale } = useTranslations()

  const query = useAdminTotal(
    adminQueryKeys.orders(listEndpoint),
    listEndpoint,
    (json) => parseOrdersGatewayResponse(json).total,
  )

  const value = query.isSuccess ? query.data.toLocaleString(intlLocale) : query.isPending ? '…' : '—'
  const supportingText = query.isError
    ? t('dashboard.orderTotal.loadError')
    : query.isSuccess
      ? t('dashboard.orderTotal.supportingText')
      : undefined

  return (
    <DashboardMetricCard
      title={t('dashboard.orderTotal.title')}
      value={value}
      supportingText={supportingText}
      icon={<ReceiptLongRounded />}
      accent="info"
    />
  )
}
