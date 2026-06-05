'use client'

import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { DashboardMicroservicesClient } from '@/app/components/dashboard/DashboardMicroservicesClient'
import { DashboardOrderTotalCard } from '@/app/components/dashboard/DashboardOrderTotalCard'
import { DashboardProductTotalCard } from '@/app/components/dashboard/DashboardProductTotalCard'
import { DashboardUserTotalCard } from '@/app/components/dashboard/DashboardUserTotalCard'
import { useTranslations } from '@/app/i18n/use-translations'

export function DashboardPageContent() {
  const { t } = useTranslations()

  return (
    <Stack spacing={3} sx={{ pt: 1 }}>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
        {t('dashboard.title')}
      </Typography>

      <Stack spacing={2}>
        <Stack spacing={0.25}>
          <Typography
            component="span"
            sx={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.2em',
              color: 'primary.main',
            }}
          >
            {t('dashboard.overviewTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('dashboard.overviewSubtitle')}
          </Typography>
        </Stack>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DashboardUserTotalCard />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DashboardProductTotalCard />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DashboardOrderTotalCard />
          </Grid>
        </Grid>
      </Stack>

      <Divider />

      <DashboardMicroservicesClient />
    </Stack>
  )
}
