'use client'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import { PieChart } from '@mui/x-charts/PieChart'

import { MetricsCardShell } from './MetricsCardShell'

export type OrdersStatusSlice = {
  label: string
  percent: number
}

export type OrdersByStatusCardProps = {
  totalLabel?: string
  totalValue: number
  slices: OrdersStatusSlice[]
  title?: string
  subtitle?: string
}

export function OrdersByStatusCard({
  totalLabel = 'TOTAL',
  totalValue,
  slices,
  title = 'Órdenes por Estado',
  subtitle = 'Distribución logística actual',
}: OrdersByStatusCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const colors = [
    nc.primary,
    nc.primary_container,
    alpha(nc.outline_variant, 0.85),
    alpha(nc.secondary, 0.6),
  ]

  const normalized = (() => {
    const safeTotal = Math.max(0, totalValue)
    const rawPercents = slices.map((s) => Math.max(0, s.percent))
    const sum = rawPercents.reduce((acc, p) => acc + p, 0) || 1

    const normalizedPercents = rawPercents.map((p) => (100 * p) / sum)

    // Convertimos % -> cantidad para que el tooltip muestre números (más claro).
    // Ajustamos el último slice para que la suma cierre en `totalValue`.
    const counts = normalizedPercents.map((p, idx, arr) => {
      const accBefore = arr
        .slice(0, idx)
        .reduce((sum, pPrev) => sum + Math.round((safeTotal * pPrev) / 100), 0)
      if (idx === arr.length - 1) return Math.max(0, safeTotal - accBefore)
      return Math.max(0, Math.round((safeTotal * p) / 100))
    })

    return slices.map((s, idx) => ({
      label: s.label,
      percent: normalizedPercents[idx] ?? 0,
      count: counts[idx] ?? 0,
    }))
  })()

  return (
    <MetricsCardShell title={title} subtitle={subtitle}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems="center">
        <Box sx={{ position: 'relative', width: 220, height: 220, flexShrink: 0 }}>
          <PieChart
            width={220}
            height={220}
            hideLegend
            sx={{
              '& .MuiPieArc-root': {
                filter: `drop-shadow(0px 18px 34px ${alpha(nc.inverse_surface, theme.palette.mode === 'dark' ? 0.25 : 0.08)})`,
              },
              '& .MuiPieArc-root.Mui-highlighted': {
                filter: `drop-shadow(0px 22px 44px ${alpha(nc.primary, theme.palette.mode === 'dark' ? 0.25 : 0.16)})`,
              },
            }}
            series={[
              {
                innerRadius: 62,
                outerRadius: 86,
                paddingAngle: 4,
                cornerRadius: 10,
                startAngle: -90,
                endAngle: 270,
                highlightScope: { highlight: 'item', fade: 'global' },
                data: normalized.map((s, idx) => ({
                  id: idx,
                  // Valor absoluto para el tooltip (cantidad).
                  value: Math.max(0, s.count),
                  label: s.label,
                  color: colors[idx % colors.length],
                })),
              },
            ]}
          />

          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              pointerEvents: 'none',
            }}
          >
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.03em', color: nc.primary }}>
              {totalValue}
            </Typography>
            <Typography variant="overline" sx={{ letterSpacing: '0.18em', fontWeight: 900, color: nc.on_surface_variant }}>
              {totalLabel}
            </Typography>
          </Box>
        </Box>

        <Stack spacing={1.25} sx={{ flex: 1, width: '100%' }}>
          {normalized.map((s, idx) => (
            <Stack
              key={s.label}
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{
                px: 1.25,
                py: 1,
                borderRadius: 999,
                bgcolor: alpha(nc.surface_container_low, theme.palette.mode === 'dark' ? 0.3 : 0.55),
                border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.16 : 0.4)}`,
              }}
            >
              <Box sx={{ width: 10, height: 10, borderRadius: 999, bgcolor: colors[idx % colors.length] }} />
              <Typography variant="body2" sx={{ fontWeight: 700, color: nc.on_surface_variant, flex: 1 }}>
                {s.label}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 900, color: nc.on_surface, width: 56, textAlign: 'right' }}>
                {Math.round(s.percent)}%
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Stack>
    </MetricsCardShell>
  )
}

