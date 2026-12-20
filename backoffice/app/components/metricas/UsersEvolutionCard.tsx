'use client'

import PeopleRounded from '@mui/icons-material/PeopleRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import dynamic from 'next/dynamic'

import { MetricsCardShell } from './MetricsCardShell'
import type { MetricsChartAccent } from './MetricsEvolutionChart'

import type { MetricsChartKind } from '@/app/lib/metrics-chart-kind'
import type { MetricsChartPoint } from '@/app/lib/metrics-chart-points'
import { useTranslations } from '@/app/i18n/use-translations'

const MetricsEvolutionChart = dynamic(
  () => import('./MetricsEvolutionChart').then((mod) => mod.MetricsEvolutionChart),
  {
    ssr: false,
    loading: () => (
      <Box sx={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', px: 1 }}>
        <Skeleton variant="rounded" width="100%" height={140} animation="wave" sx={{ borderRadius: 2 }} />
      </Box>
    ),
  },
)

export type UsersEvolutionPoint = MetricsChartPoint

export type MetricsEvolutionVariant = MetricsChartAccent

export type UsersEvolutionCardProps = {
  points: MetricsChartPoint[]
  badgeText?: string
  title?: string
  subtitle?: string
  footnote?: string
  variant?: MetricsEvolutionVariant
  chartKind?: MetricsChartKind
  formatYAxisValue?: (value: number) => string
}

function variantIcon(variant: MetricsEvolutionVariant) {
  return variant === 'orders' ? <ReceiptLongRounded aria-hidden /> : <PeopleRounded aria-hidden />
}

export function UsersEvolutionCard({
  points,
  badgeText,
  title,
  subtitle,
  footnote,
  variant = 'users',
  chartKind = 'bar',
  formatYAxisValue,
}: UsersEvolutionCardProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors

  const resolvedTitle = title ?? t('metrics.usersEvolution.title')
  const resolvedSubtitle = subtitle ?? t('metrics.usersEvolution.subtitleDefault')
  const resolvedBadge = badgeText ?? t('metrics.usersEvolution.badgeMock')
  const resolvedFootnote = footnote ?? t('metrics.usersEvolution.footnoteMock')

  return (
    <MetricsCardShell
      title={resolvedTitle}
      subtitle={resolvedSubtitle}
      icon={variantIcon(variant)}
      action={
        <Chip
          label={resolvedBadge}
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
            height: 200,
            borderRadius: 4,
            bgcolor: alpha(nc.surface_container_low, theme.palette.mode === 'dark' ? 0.55 : 0.65),
            border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.18 : 0.5)}`,
            px: 2,
            py: 1.5,
          }}
        >
          <MetricsEvolutionChart
            points={points}
            accent={variant}
            chartKind={chartKind}
            formatYAxisValue={formatYAxisValue}
          />
        </Box>
        {resolvedFootnote ? (
          <Typography variant="caption" sx={{ color: nc.on_surface_variant, fontWeight: 600 }}>
            {resolvedFootnote}
          </Typography>
        ) : null}
      </Stack>
    </MetricsCardShell>
  )
}

