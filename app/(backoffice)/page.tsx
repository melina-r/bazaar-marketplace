import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { DashboardMicroservicesClient } from '@/app/components/dashboard/DashboardMicroservicesClient'

export default function DashboardPage() {
  return (
    <Stack spacing={3} sx={{ pt: 1 }}>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
        Panel
      </Typography>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard title="Usuarios totales" value="1,240" supportingText="+ 12% este mes" delta={{ value: '+12%', direction: 'up' }} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard title="Órdenes recientes" value="85" supportingText="Hoy" delta={{ value: 'Pico de tráfico', direction: 'down' }} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard title="Productos activos" value="5,430" supportingText="Stock saludable" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardMetricCard title="Alertas de moderación" value="12" supportingText="Acción requerida" tone="attention" />
        </Grid>
      </Grid>

      <Divider />

      <DashboardMicroservicesClient />
    </Stack>
  )
}
