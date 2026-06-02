'use client'

import { useMemo, useState } from 'react'

import { useQuery } from '@tanstack/react-query'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'

import { MetricsToolbar, type MetricsPeriodId } from '@/app/components/metricas/MetricsToolbar'
import { UsersEvolutionCard } from '@/app/components/metricas/UsersEvolutionCard'
import { useTranslations } from '@/app/i18n/use-translations'
import { bffJson } from '@/app/lib/api/bff-json'
import { userMetricsParamsForPeriod } from '@/app/lib/metrics-user-query'
import { bffAdminUserMetricsPath } from '@/app/lib/query/bff-paths'
import {
  parseUserMetricsGatewayResponse,
  userMetricsToBarChartPoints,
} from '@/app/lib/user-metrics-gateway-response'

export function MetricasPageClient() {
  const { t, intlLocale } = useTranslations()
  const [period, setPeriod] = useState<MetricsPeriodId>('7d')
  const params = useMemo(() => userMetricsParamsForPeriod(period), [period])
  const endpoint = useMemo(() => bffAdminUserMetricsPath(params), [params])

  const metricsQuery = useQuery({
    queryKey: ['admin', 'user-metrics', params.startDate, params.endDate, params.interval] as const,
    queryFn: async ({ signal }) => parseUserMetricsGatewayResponse(await bffJson(endpoint, signal)),
    retry: false,
  })

  const chartPoints = useMemo(() => {
    if (!metricsQuery.data) return []
    return userMetricsToBarChartPoints(metricsQuery.data)
  }, [metricsQuery.data])

  const badgeText =
    metricsQuery.data !== undefined && metricsQuery.data !== null
      ? t('metrics.usersEvolution.usersCount', {
          count: metricsQuery.data.totalUsersOverall.toLocaleString(intlLocale),
        })
      : undefined

  return (
    <Stack spacing={2.5} sx={{ pt: 1 }}>
      <MetricsToolbar period={period} onPeriodChange={setPeriod} />

      {metricsQuery.isPending ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress aria-label={t('metrics.usersEvolution.loadingAria')} />
        </Box>
      ) : metricsQuery.isError || metricsQuery.data === null ? (
        <Alert severity="warning" variant="outlined">
          {t('metrics.usersEvolution.loadError')}
        </Alert>
      ) : (
        <UsersEvolutionCard
          points={chartPoints.length > 0 ? chartPoints : [{ label: '—', value: 0 }]}
          badgeText={badgeText}
          title={t('metrics.usersEvolution.title')}
          subtitle={t('metrics.usersEvolution.subtitleInterval', { interval: params.interval })}
          footnote=""
        />
      )}
    </Stack>
  )
}
