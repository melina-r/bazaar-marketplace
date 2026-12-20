'use client'

import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded'
import Link from 'next/link'

import { PageHeader } from '@/app/components/PageHeader'
import { DashboardInsightsPanel } from '@/app/components/dashboard/DashboardInsightsPanel'
import { DashboardMicroservicesClient } from '@/app/components/dashboard/DashboardMicroservicesClient'
import { DashboardOrderTotalCard } from '@/app/components/dashboard/DashboardOrderTotalCard'
import { DashboardProductTotalCard } from '@/app/components/dashboard/DashboardProductTotalCard'
import { DashboardTransactedAmountCard } from '@/app/components/dashboard/DashboardTransactedAmountCard'
import { DashboardUserTotalCard } from '@/app/components/dashboard/DashboardUserTotalCard'
import { useTranslations } from '@/app/i18n/use-translations'

export function DashboardPageContent() {
  const { t } = useTranslations()

  return (
    <Stack spacing={3} sx={{ pt: 1 }}>
      <PageHeader
        titleComponent="h1"
        eyebrow={t('dashboard.page.eyebrow')}
        title={t('dashboard.title')}
        subtitle={t('dashboard.page.subtitle')}
        actions={
          <Button
            component={Link}
            href="/metricas"
            variant="outlined"
            endIcon={<ArrowForwardRounded />}
            sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}
          >
            {t('dashboard.page.viewMetrics')}
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <DashboardUserTotalCard />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <DashboardProductTotalCard />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <DashboardOrderTotalCard />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <DashboardTransactedAmountCard />
        </Grid>
      </Grid>

      <DashboardInsightsPanel />

      <DashboardMicroservicesClient />
    </Stack>
  )
}
