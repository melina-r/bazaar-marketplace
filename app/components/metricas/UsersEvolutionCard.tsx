'use client'

import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import { BarChart } from '@mui/x-charts/BarChart'

import { MetricsCardShell } from './MetricsCardShell'

export type UsersEvolutionPoint = { label: string; value: number }

export type UsersEvolutionCardProps = {
  points: UsersEvolutionPoint[]
  badgeText?: string
  title?: string
  subtitle?: string
}

export function UsersEvolutionCard({
  points,
  badgeText = '+12.4% vs prev.',
  title = 'Evolución de Usuarios',
  subtitle = 'Crecimiento orgánico semanal',
}: UsersEvolutionCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <MetricsCardShell
      title={title}
      subtitle={subtitle}
      action={
        <Chip
          label={badgeText}
          size="small"
          sx={{
            bgcolor: alpha(nc.surface_container, 0.9),
            color: nc.on_surface_variant,
            fontWeight: 800,
            borderRadius: 999,
          }}
        />
      }
    >
      <Stack spacing={1.5}>
        <Box
          sx={{
            height: 260,
            borderRadius: 4,
            bgcolor: alpha(nc.surface_container_low, theme.palette.mode === 'dark' ? 0.55 : 0.65),
            border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.18 : 0.5)}`,
            px: 2,
            py: 1.5,
          }}
        >
          <BarChart
            height={230}
            hideLegend
            sx={{
              // Gridlines suaves
              '& .MuiChartsGrid-line': {
                stroke: alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.18 : 0.35),
                strokeDasharray: '3 6',
              },
              // Ejes y ticks
              '& .MuiChartsAxis-line': { stroke: alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.2 : 0.45) },
              '& .MuiChartsAxis-tick': { stroke: alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.2 : 0.45) },
              // Barras
              '& .MuiBarElement-root': {
                filter: `drop-shadow(0px 16px 30px ${alpha(nc.inverse_surface, theme.palette.mode === 'dark' ? 0.22 : 0.08)})`,
              },
              '& .MuiBarElement-root.Mui-highlighted': {
                filter: `drop-shadow(0px 22px 44px ${alpha(nc.primary, theme.palette.mode === 'dark' ? 0.22 : 0.16)})`,
              },
            }}
            xAxis={[
              {
                scaleType: 'band',
                data: points.map((p) => p.label),
                tickLabelStyle: { fontFamily: theme.typography.fontFamily, fontWeight: 800, fill: nc.on_surface_variant },
              },
            ]}
            yAxis={[
              {
                tickLabelStyle: { fontFamily: theme.typography.fontFamily, fontWeight: 700, fill: nc.on_surface_variant },
              },
            ]}
            series={[
              {
                data: points.map((p) => p.value),
                color: alpha(nc.primary_container, theme.palette.mode === 'dark' ? 0.75 : 0.92),
                highlightScope: { highlight: 'item', fade: 'global' },
              },
            ]}
            margin={{ left: 36, right: 18, top: 12, bottom: 28 }}
            borderRadius={14}
            grid={{ horizontal: true }}
          />
        </Box>
        <Typography variant="caption" sx={{ color: nc.on_surface_variant, fontWeight: 600 }}>
          *Datos simulados para UI. Conectaremos a la API cuando esté lista.
        </Typography>
      </Stack>
    </MetricsCardShell>
  )
}

