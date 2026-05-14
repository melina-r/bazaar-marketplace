'use client'

import { useMemo, useState } from 'react'

import { useQuery } from '@tanstack/react-query'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'

import { MetricsToolbar, type MetricsPeriodId } from '@/app/components/metricas/MetricsToolbar'
import { UsersEvolutionCard } from '@/app/components/metricas/UsersEvolutionCard'
import { bffJson } from '@/app/lib/api/bff-json'
import { userMetricsParamsForPeriod } from '@/app/lib/metrics-user-query'
import { bffAdminUserMetricsPath } from '@/app/lib/query/bff-paths'
import {
  parseUserMetricsGatewayResponse,
  userMetricsToBarChartPoints,
} from '@/app/lib/user-metrics-gateway-response'

export function MetricasPageClient() {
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
      ? `${metricsQuery.data.totalUsersOverall.toLocaleString('es-AR')} usuarios`
      : undefined

  return (
    <Stack spacing={2.5} sx={{ pt: 1 }}>
      <MetricsToolbar period={period} onPeriodChange={setPeriod} />

      {metricsQuery.isPending ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress aria-label="Cargando métricas de usuarios" />
        </Box>
      ) : metricsQuery.isError || metricsQuery.data === null ? (
        <Alert severity="warning" variant="outlined">
          No pudimos cargar la evolución de usuarios. Intentá de nuevo más tarde o revisá el estado del servicio de
          perfiles.
        </Alert>
      ) : (
        <UsersEvolutionCard
          points={chartPoints.length > 0 ? chartPoints : [{ label: '—', value: 0 }]}
          badgeText={badgeText}
          title="Evolución de Usuarios"
          subtitle={`Altas por intervalo (${params.interval}) en el período seleccionado.`}
          footnote=""
        />
      )}
    </Stack>
  )
}
