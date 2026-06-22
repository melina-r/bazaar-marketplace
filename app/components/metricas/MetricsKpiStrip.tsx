'use client'

import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'
import PeopleRounded from '@mui/icons-material/PeopleRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'
import Grid from '@mui/material/Grid'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { useTranslations } from '@/app/i18n/use-translations'

export type MetricsKpiValue = {
  display: string
  loading: boolean
  error: boolean
}

export type MetricsKpiStripProps = {
  users: MetricsKpiValue
  orders: MetricsKpiValue
  unitsSold: MetricsKpiValue
}

function supportingText(
  item: MetricsKpiValue,
  success: string,
  loadError: string,
): string | undefined {
  if (item.loading) return undefined
  if (item.error) return loadError
  return success
}

export function MetricsKpiStrip({ users, orders, unitsSold }: MetricsKpiStripProps) {
  const { t } = useTranslations()

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 4 }}>
        <DashboardMetricCard
          title={t('metrics.kpi.usersTitle')}
          value={users.loading ? '…' : users.error ? '—' : users.display}
          supportingText={supportingText(users, t('metrics.kpi.usersSupporting'), t('metrics.kpi.loadError'))}
          icon={<PeopleRounded />}
          accent="tertiary"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <DashboardMetricCard
          title={t('metrics.kpi.ordersTitle')}
          value={orders.loading ? '…' : orders.error ? '—' : orders.display}
          supportingText={supportingText(orders, t('metrics.kpi.ordersSupporting'), t('metrics.kpi.loadError'))}
          icon={<ReceiptLongRounded />}
          accent="primary"
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <DashboardMetricCard
          title={t('metrics.kpi.unitsTitle')}
          value={unitsSold.loading ? '…' : unitsSold.error ? '—' : unitsSold.display}
          supportingText={supportingText(
            unitsSold,
            t('metrics.kpi.unitsSupporting'),
            t('metrics.kpi.loadError'),
          )}
          icon={<Inventory2Rounded />}
          accent="secondary"
        />
      </Grid>
    </Grid>
  )
}
