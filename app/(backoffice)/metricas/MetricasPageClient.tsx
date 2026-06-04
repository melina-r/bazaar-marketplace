'use client'

import { useCallback, useMemo, useState } from 'react'

import { keepPreviousData, useQuery } from '@tanstack/react-query'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'

import { MetricsToolbar, type MetricsPeriodId } from '@/app/components/metricas/MetricsToolbar'
import { OrdersByStatusCard } from '@/app/components/metricas/OrdersByStatusCard'
import { UsersEvolutionCard } from '@/app/components/metricas/UsersEvolutionCard'
import { useTranslations } from '@/app/i18n/use-translations'
import { bffJson } from '@/app/lib/api/bff-json'
import { userMetricsParamsForPeriod } from '@/app/lib/metrics-user-query'
import {
  orderMetricsToBarChartPoints,
  orderMetricsToStatusSlices,
  parseOrderMetricsGatewayResponse,
} from '@/app/lib/order-metrics-gateway-response'
import { bffAdminOrderMetricsPath, bffAdminUserMetricsPath } from '@/app/lib/query/bff-paths'
import {
  parseUserMetricsGatewayResponse,
  userMetricsToBarChartPoints,
} from '@/app/lib/user-metrics-gateway-response'

const KNOWN_ORDER_STATUS_KEYS = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const

export function MetricasPageClient() {
  const { t, intlLocale } = useTranslations()
  const [period, setPeriod] = useState<MetricsPeriodId>('7d')
  const params = useMemo(() => userMetricsParamsForPeriod(period), [period])

  const usersEndpoint = useMemo(() => bffAdminUserMetricsPath(params), [params])
  const ordersEndpoint = useMemo(() => bffAdminOrderMetricsPath(params), [params])

  const userMetricsQuery = useQuery({
    queryKey: ['admin', 'user-metrics', params.startDate, params.endDate, params.interval] as const,
    queryFn: async ({ signal }) => parseUserMetricsGatewayResponse(await bffJson(usersEndpoint, signal)),
    retry: false,
    placeholderData: keepPreviousData,
  })

  const orderMetricsQuery = useQuery({
    queryKey: ['admin', 'order-metrics', params.startDate, params.endDate, params.interval] as const,
    queryFn: async ({ signal }) => parseOrderMetricsGatewayResponse(await bffJson(ordersEndpoint, signal)),
    retry: false,
    placeholderData: keepPreviousData,
  })

  const translateOrderStatus = useCallback(
    (status: string): string => {
      const normalized = status.trim().toLowerCase()
      const known = KNOWN_ORDER_STATUS_KEYS.find((key) => key === normalized)
      if (known) return t(`orders.status.${known}`)
      return status
    },
    [t],
  )

  const userChartPoints = useMemo(() => {
    if (!userMetricsQuery.data) return []
    return userMetricsToBarChartPoints(userMetricsQuery.data)
  }, [userMetricsQuery.data])

  const orderChartPoints = useMemo(() => {
    if (!orderMetricsQuery.data) return []
    return orderMetricsToBarChartPoints(orderMetricsQuery.data)
  }, [orderMetricsQuery.data])

  const orderStatusSlices = useMemo(() => {
    if (!orderMetricsQuery.data) return []
    return orderMetricsToStatusSlices(orderMetricsQuery.data, translateOrderStatus)
  }, [orderMetricsQuery.data, translateOrderStatus])

  const usersBadgeText =
    userMetricsQuery.data !== undefined && userMetricsQuery.data !== null
      ? t('metrics.usersEvolution.usersCount', {
          count: userMetricsQuery.data.totalUsersOverall.toLocaleString(intlLocale),
        })
      : undefined

  const ordersBadgeText =
    orderMetricsQuery.data !== undefined && orderMetricsQuery.data !== null
      ? t('metrics.ordersEvolution.ordersCount', {
          count: orderMetricsQuery.data.totalOrdersOverall.toLocaleString(intlLocale),
        })
      : undefined

  return (
    <Stack spacing={2.5} sx={{ pt: 1 }}>
      <MetricsToolbar period={period} onPeriodChange={setPeriod} />

      {userMetricsQuery.isPending ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress aria-label={t('metrics.usersEvolution.loadingAria')} />
        </Box>
      ) : userMetricsQuery.isError || userMetricsQuery.data === null ? (
        <Alert severity="warning" variant="outlined">
          {t('metrics.usersEvolution.loadError')}
        </Alert>
      ) : (
        <UsersEvolutionCard
          points={userChartPoints.length > 0 ? userChartPoints : [{ label: '—', value: 0 }]}
          badgeText={usersBadgeText}
          title={t('metrics.usersEvolution.title')}
          subtitle={t('metrics.usersEvolution.subtitleInterval', { interval: params.interval })}
          footnote=""
        />
      )}

      {orderMetricsQuery.isPending ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress aria-label={t('metrics.ordersEvolution.loadingAria')} />
        </Box>
      ) : orderMetricsQuery.isError || orderMetricsQuery.data === null ? (
        <Alert severity="warning" variant="outlined">
          {t('metrics.ordersEvolution.loadError')}
        </Alert>
      ) : (
        <Stack spacing={2.5}>
          <UsersEvolutionCard
            points={orderChartPoints.length > 0 ? orderChartPoints : [{ label: '—', value: 0 }]}
            badgeText={ordersBadgeText}
            title={t('metrics.ordersEvolution.title')}
            subtitle={t('metrics.ordersEvolution.subtitleInterval', { interval: params.interval })}
            footnote=""
          />

          {orderStatusSlices.length > 0 ? (
            <OrdersByStatusCard
              totalValue={orderMetricsQuery.data.totalOrdersOverall}
              slices={orderStatusSlices}
            />
          ) : null}
        </Stack>
      )}
    </Stack>
  )
}
