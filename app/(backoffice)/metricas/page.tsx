import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { ExportCsvSnackbar } from '@/app/components/metricas/ExportCsvSnackbar'
import { MetricsToolbar, type MetricsPeriodId } from '@/app/components/metricas/MetricsToolbar'
import { OrdersByStatusCard } from '@/app/components/metricas/OrdersByStatusCard'
import { ProductsRankingCard } from '@/app/components/metricas/ProductsRankingCard'
import { UsersEvolutionCard } from '@/app/components/metricas/UsersEvolutionCard'

export default function MetricasPage() {
  const period: MetricsPeriodId = '7d'

  return (
    <Stack spacing={2.5} sx={{ pt: 1 }}>
      <MetricsToolbar period={period} />

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <UsersEvolutionCard
            points={[
              { label: 'LUN', value: 380 },
              { label: 'MAR', value: 540 },
              { label: 'MIÉ', value: 460 },
              { label: 'JUE', value: 700 },
              { label: 'VIE', value: 860 },
              { label: 'SÁB', value: 760 },
              { label: 'DOM', value: 940 },
            ]}
          />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <OrdersByStatusCard
            totalValue={842}
            slices={[
              { label: 'Completadas', percent: 70 },
              { label: 'En Proceso', percent: 20 },
              { label: 'Canceladas', percent: 10 },
            ]}
          />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <ProductsRankingCard
            items={[
              {
                rank: 1,
                name: "Vaso Orgánico 'Pam…",
                viewsLabel: '152 vtas.',
                imageSrc: 'https://images.unsplash.com/photo-1523413651479-597eb2da0ad6?auto=format&fit=crop&w=640&q=60',
              },
              {
                rank: 2,
                name: 'Lámpara Cúpula Ám…',
                viewsLabel: '128 vtas.',
                imageSrc: 'https://images.unsplash.com/photo-1505691723518-36a5ac3b2a4a?auto=format&fit=crop&w=640&q=60',
              },
              {
                rank: 3,
                name: "Silla Escultural 'Nór…",
                viewsLabel: '94 vtas.',
                imageSrc: 'https://images.unsplash.com/photo-1549497538-303791108f95?auto=format&fit=crop&w=640&q=60',
              },
              {
                rank: 4,
                name: 'Set Escritorio Curator',
                viewsLabel: '81 vtas.',
                imageSrc: 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=640&q=60',
              },
              {
                rank: 5,
                name: 'Bitácora Cuero Crudo',
                viewsLabel: '67 vtas.',
                imageSrc: 'https://images.unsplash.com/photo-1526481280695-3c687fd643ed?auto=format&fit=crop&w=640&q=60',
              },
            ]}
          />
        </Grid>
      </Grid>

      <Typography variant="caption" color="text.secondary">
        Nota: esta pantalla usa datos de ejemplo hasta conectar endpoints.
      </Typography>

      <ExportCsvSnackbar open={false} />
    </Stack>
  )
}
