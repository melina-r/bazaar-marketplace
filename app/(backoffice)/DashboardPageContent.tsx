'use client'

import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { DashboardMicroservicesClient } from '@/app/components/dashboard/DashboardMicroservicesClient'
import { DashboardUserTotalCard } from '@/app/components/dashboard/DashboardUserTotalCard'

export function DashboardPageContent() {
  return (
    <Stack spacing={3} sx={{ pt: 1 }}>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
        Panel
      </Typography>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <DashboardUserTotalCard />
        </Grid>
      </Grid>

      <Divider />

      <DashboardMicroservicesClient />
    </Stack>
  )
}
