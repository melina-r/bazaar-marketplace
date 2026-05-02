import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { MicroservicesSection } from '@/app/components/dashboard/MicroservicesSection'

export default function DashboardPage() {
  return (
    <Stack spacing={3} sx={{ pt: 1 }}>
      <Stack spacing={0.75}>
        <Typography component="h1" variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
          Panel
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Resumen operativo del backoffice (mock). Más adelante conectamos métricas reales.
        </Typography>
      </Stack>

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

      <MicroservicesSection
        items={[
          {
            kind: 'gateway',
            name: 'API Gateway',
            region: 'us-east-1',
            uptimeLabel: '100%',
            latencyMs: 12,
            health: 'ok',
            spark: [0.35, 0.42, 0.4, 0.55, 0.48, 0.62],
          },
          {
            kind: 'auth',
            name: 'Autenticación',
            region: 'us-east-1',
            uptimeLabel: '99.9%',
            latencyMs: 45,
            health: 'ok',
            spark: [0.55, 0.52, 0.58, 0.6, 0.57, 0.63],
          },
          {
            kind: 'catalog',
            name: 'Catálogo de Productos',
            region: 'sa-east-1',
            uptimeLabel: '98.4%',
            latencyMs: 124,
            health: 'degraded',
            spark: [0.62, 0.58, 0.55, 0.52, 0.48, 0.44],
          },
          {
            kind: 'payments',
            name: 'Pasarela de Pagos',
            region: 'global-edge',
            uptimeLabel: '99.99%',
            latencyMs: 180,
            health: 'ok',
            spark: [0.45, 0.5, 0.52, 0.54, 0.53, 0.56],
          },
        ]}
      />
    </Stack>
  )
}
