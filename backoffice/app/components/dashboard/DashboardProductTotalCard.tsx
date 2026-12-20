'use client'

import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { useAdminTotal } from '@/app/components/dashboard/use-admin-total'
import { useTranslations } from '@/app/i18n/use-translations'
import { parseProductsGatewayResponse } from '@/app/lib/products-gateway-response'
import { BFF_ADMIN_PRODUCTS_LIST } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

const listEndpoint = `${BFF_ADMIN_PRODUCTS_LIST}?page=1&pageSize=1`

export function DashboardProductTotalCard() {
  const { t, intlLocale } = useTranslations()

  const query = useAdminTotal(
    adminQueryKeys.products(listEndpoint),
    listEndpoint,
    (json) => parseProductsGatewayResponse(json).total,
  )

  const value = query.isSuccess ? query.data.toLocaleString(intlLocale) : query.isPending ? '…' : '—'
  const supportingText = query.isError
    ? t('dashboard.productTotal.loadError')
    : query.isSuccess
      ? t('dashboard.productTotal.supportingText')
      : undefined

  return (
    <DashboardMetricCard
      title={t('dashboard.productTotal.title')}
      value={value}
      supportingText={supportingText}
      icon={<Inventory2Rounded />}
      accent="tertiary"
    />
  )
}
