'use client'

import Box from '@mui/material/Box'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import dynamic from 'next/dynamic'

import { MetricsCardShell } from './MetricsCardShell'

import { useTranslations } from '@/app/i18n/use-translations'

const OrdersByStatusPieChart = dynamic(
  () => import('./OrdersByStatusPieChart').then((mod) => mod.OrdersByStatusPieChart),
  {
    ssr: false,
    loading: () => <Skeleton variant="circular" width={180} height={180} animation="wave" sx={{ flexShrink: 0 }} />,
  },
)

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
  totalLabel,
  totalValue,
  slices,
  title,
  subtitle,
}: OrdersByStatusCardProps) {
  const theme = useTheme()
  const { t, intlLocale } = useTranslations()
  const nc = theme.stitch.namedColors

  const resolvedTotalLabel = totalLabel ?? t('metrics.ordersByStatus.totalLabel')
  const resolvedTitle = title ?? t('metrics.ordersByStatus.title')
  const resolvedSubtitle = subtitle ?? t('metrics.ordersByStatus.subtitle')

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
    <MetricsCardShell title={resolvedTitle} subtitle={resolvedSubtitle}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems="center">
        <Box sx={{ position: 'relative', width: 180, height: 180, flexShrink: 0 }}>
          <OrdersByStatusPieChart
            data={normalized.map((s, idx) => ({
              id: idx,
              value: Math.max(0, s.count),
              label: s.label,
              color: colors[idx % colors.length],
            }))}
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
            <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.03em', color: nc.primary }}>
              {totalValue}
            </Typography>
            <Typography
              variant="overline"
              sx={{ fontSize: 9, letterSpacing: '0.16em', fontWeight: 900, color: nc.on_surface_variant }}
            >
              {resolvedTotalLabel}
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            flex: 1,
            width: '100%',
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 1.25,
          }}
        >
          {normalized.map((s, idx) => (
            <Stack
              key={s.label}
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{
                px: 1.5,
                py: 1,
                borderRadius: 2.5,
                bgcolor: alpha(nc.surface_container_low, theme.palette.mode === 'dark' ? 0.3 : 0.55),
                border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.16 : 0.4)}`,
              }}
            >
              <Box sx={{ width: 10, height: 10, borderRadius: 999, bgcolor: colors[idx % colors.length], flexShrink: 0 }} />
              <Typography variant="body2" sx={{ fontWeight: 700, color: nc.on_surface_variant, flex: 1, minWidth: 0 }} noWrap>
                {s.label}
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontWeight: 700, color: nc.on_surface_variant, fontVariantNumeric: 'tabular-nums' }}
              >
                {s.count.toLocaleString(intlLocale)}
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontWeight: 900, color: nc.on_surface, width: 48, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
              >
                {Math.round(s.percent)}%
              </Typography>
            </Stack>
          ))}
        </Box>
      </Stack>
    </MetricsCardShell>
  )
}

