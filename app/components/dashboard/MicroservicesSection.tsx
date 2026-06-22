'use client'

import { useMemo } from 'react'

import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import {
  MicroserviceStatusCard,
  MicroserviceStatusCardSkeleton,
  type MicroserviceStatusCardProps,
} from '@/app/components/dashboard/MicroserviceStatusCard'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type MicroservicesSectionItem =
  | MicroserviceStatusCardProps
  | { loading: true; kind: MicroserviceStatusCardProps['kind']; name: string }

export type MicroservicesSectionProps = {
  title?: string
  items: MicroservicesSectionItem[]
}

function isSectionItemLoading(it: MicroservicesSectionItem): it is Extract<MicroservicesSectionItem, { loading: true }> {
  return 'loading' in it && it.loading === true
}

function computeSummary(items: MicroservicesSectionItem[]) {
  const loaded = items.filter((it): it is MicroserviceStatusCardProps => !isSectionItemLoading(it))
  if (loaded.length === 0) return null

  const healthy = loaded.filter((it) => it.health === 'ok').length
  const degraded = loaded.length - healthy
  const avgLatency = Math.round(loaded.reduce((acc, it) => acc + it.latencyMs, 0) / loaded.length)

  return { total: loaded.length, healthy, degraded, avgLatency, pending: items.length - loaded.length }
}

export function MicroservicesSection({ title, items }: MicroservicesSectionProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors
  const resolvedTitle = title ?? t('dashboard.microservices.title')
  const summary = useMemo(() => computeSummary(items), [items])

  const leftColumn = items.filter((_, index) => index % 2 === 0)
  const rightColumn = items.filter((_, index) => index % 2 === 1)

  const renderColumn = (columnItems: MicroservicesSectionItem[], columnKey: string) => (
    <Stack
      key={columnKey}
      divider={<Divider flexItem sx={{ borderColor: alpha(nc.outline_variant, 0.28) }} />}
      sx={{ minWidth: 0 }}
    >
      {columnItems.map((it) =>
        isSectionItemLoading(it) ? (
          <MicroserviceStatusCardSkeleton key={`${it.kind}-${it.name}-loading`} serviceLabel={it.name} />
        ) : (
          <MicroserviceStatusCard key={`${it.kind}-${it.name}`} {...it} />
        ),
      )}
    </Stack>
  )

  return (
    <Card
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.2 : 0.5)}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow: theme.stitch.editorialShadow,
        overflow: 'hidden',
      }}
    >
      <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
          sx={{
            px: 2,
            py: 1.5,
            borderBottom: `1px solid ${alpha(nc.outline_variant, 0.35)}`,
            bgcolor: alpha(nc.surface_container, theme.palette.mode === 'dark' ? 0.25 : 0.45),
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 900, letterSpacing: '-0.02em', color: nc.primary }}>
            {resolvedTitle}
          </Typography>

          {summary ? (
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
              <Chip
                size="small"
                label={t('dashboard.microservices.summaryHealthy', {
                  healthy: summary.healthy,
                  total: items.length,
                })}
                sx={{ height: 24, fontWeight: 800, borderRadius: 999 }}
              />
              {summary.degraded > 0 ? (
                <Chip
                  size="small"
                  color="error"
                  variant="outlined"
                  label={t('dashboard.microservices.summaryDegraded', { count: summary.degraded })}
                  sx={{ height: 24, fontWeight: 800, borderRadius: 999 }}
                />
              ) : null}
              {summary.pending === 0 ? (
                <Chip
                  size="small"
                  variant="outlined"
                  label={t('dashboard.microservices.summaryAvgLatency', { ms: summary.avgLatency })}
                  sx={{ height: 24, fontWeight: 800, borderRadius: 999 }}
                />
              ) : null}
            </Stack>
          ) : null}
        </Stack>

        <Box sx={{ px: 0.5, py: 0.5 }}>
          <Grid container spacing={0}>
            <Grid size={{ xs: 12, md: 6 }} sx={{ borderRight: { md: `1px solid ${alpha(nc.outline_variant, 0.28)}` } }}>
              {renderColumn(leftColumn, 'left')}
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>{renderColumn(rightColumn, 'right')}</Grid>
          </Grid>
        </Box>
      </CardContent>
    </Card>
  )
}
