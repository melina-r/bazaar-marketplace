'use client'

import { useCallback, useMemo, useState, type ReactNode } from 'react'

import { keepPreviousData, useQuery } from '@tanstack/react-query'

import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'

import { PageHeader } from '@/app/components/PageHeader'
import { MetricsCardSkeleton } from '@/app/components/metricas/MetricsCardSkeleton'
import { MetricsErrorCard } from '@/app/components/metricas/MetricsErrorCard'
import { MetricsKpiStrip } from '@/app/components/metricas/MetricsKpiStrip'
import { MetricsSectionHeading } from '@/app/components/metricas/MetricsSectionHeading'
import { MetricsToolbar, type MetricsPeriodId } from '@/app/components/metricas/MetricsToolbar'
import { OrdersByStatusCard } from '@/app/components/metricas/OrdersByStatusCard'
import { ProductsRankingCard } from '@/app/components/metricas/ProductsRankingCard'
import { UsersEvolutionCard } from '@/app/components/metricas/UsersEvolutionCard'
import { useTranslations } from '@/app/i18n/use-translations'
import { bffJson } from '@/app/lib/api/bff-json'
import { metricsChartKindForPeriod } from '@/app/lib/metrics-chart-kind'
import type { MetricsChartPoint } from '@/app/lib/metrics-chart-points'
import { translateMetricsIntervalLabel } from '@/app/lib/metrics-interval-label'
import { userMetricsParamsForPeriod } from '@/app/lib/metrics-user-query'
import {
  formatOrderMetricsAmount,
  orderMetricsAmountToChartPoints,
  orderMetricsToChartPoints,
  orderMetricsToStatusSlices,
  orderMetricsTotalTransactedAmount,
  parseOrderMetricsGatewayResponse,
} from '@/app/lib/order-metrics-gateway-response'
import { translateOrderStatus } from '@/app/lib/orders/order-status-format'
import {
  bffAdminOrderMetricsPath,
  bffAdminTopProductsMetricsPath,
  bffAdminUserMetricsPath,
} from '@/app/lib/query/bff-paths'
import { parseTopProductsGatewayResponse } from '@/app/lib/top-products-gateway-response'
import { useTopProductImageMap } from '@/app/lib/query/use-top-product-image-map'
import {
  parseUserMetricsGatewayResponse,
  userMetricsToChartPoints,
} from '@/app/lib/user-metrics-gateway-response'

const EMPTY_CHART_POINT: MetricsChartPoint = { label: '—', value: 0, dayKey: '' }

function MetricsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack spacing={2}>
      <MetricsSectionHeading title={title} />
      {children}
    </Stack>
  )
}

export function MetricasPageClient() {
  const { t, intlLocale } = useTranslations()
  const [period, setPeriod] = useState<MetricsPeriodId>('7d')
  const params = useMemo(() => userMetricsParamsForPeriod(period), [period])
  const intervalLabel = useMemo(() => translateMetricsIntervalLabel(params.interval, t), [params.interval, t])
  const chartKind = useMemo(() => metricsChartKindForPeriod(period), [period])
  const chartRange = useMemo(
    () => ({ startDate: params.startDate, endDate: params.endDate }),
    [params.startDate, params.endDate],
  )

  const usersEndpoint = useMemo(() => bffAdminUserMetricsPath(params), [params])
  const ordersEndpoint = useMemo(() => bffAdminOrderMetricsPath(params), [params])
  const topProductsEndpoint = useMemo(
    () => bffAdminTopProductsMetricsPath({ ...params, page: 1, pageSize: 5 }),
    [params],
  )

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

  const topProductsQuery = useQuery({
    queryKey: ['admin', 'top-products', params.startDate, params.endDate] as const,
    queryFn: async ({ signal }) => parseTopProductsGatewayResponse(await bffJson(topProductsEndpoint, signal)),
    retry: false,
    placeholderData: keepPreviousData,
  })

  const translateOrderStatusLabel = useCallback(
    (status: string): string => translateOrderStatus(status, t),
    [t],
  )

  const userChartPoints = useMemo(() => {
    if (!userMetricsQuery.data) return []
    return userMetricsToChartPoints(userMetricsQuery.data, intlLocale, chartRange)
  }, [userMetricsQuery.data, intlLocale, chartRange])

  const orderChartPoints = useMemo(() => {
    if (!orderMetricsQuery.data) return []
    return orderMetricsToChartPoints(orderMetricsQuery.data, intlLocale, chartRange)
  }, [orderMetricsQuery.data, intlLocale, chartRange])

  const orderAmountChartPoints = useMemo(() => {
    if (!orderMetricsQuery.data) return []
    return orderMetricsAmountToChartPoints(orderMetricsQuery.data, intlLocale, chartRange)
  }, [orderMetricsQuery.data, intlLocale, chartRange])

  const formatAmountAxis = useCallback(
    (value: number) => formatOrderMetricsAmount(value, intlLocale),
    [intlLocale],
  )

  const orderStatusSlices = useMemo(() => {
    if (!orderMetricsQuery.data) return []
    return orderMetricsToStatusSlices(orderMetricsQuery.data, translateOrderStatusLabel)
  }, [orderMetricsQuery.data, translateOrderStatusLabel])

  const topProductIds = useMemo(
    () => topProductsQuery.data?.rows.map((row) => row.productId) ?? [],
    [topProductsQuery.data?.rows],
  )
  const imageByProductId = useTopProductImageMap(topProductIds, topProductsQuery.isSuccess)

  const rankingItems = useMemo(() => {
    const rows = topProductsQuery.data?.rows ?? []
    return rows.map((row, index) => ({
      rank: index + 1,
      productId: row.productId,
      name: row.title,
      viewsLabel: t('metrics.productsRanking.unitsSold', {
        count: row.unitsSold.toLocaleString(intlLocale),
      }),
      imageSrc: imageByProductId.get(row.productId),
    }))
  }, [topProductsQuery.data?.rows, imageByProductId, intlLocale, t])

  const totalUnitsSold = useMemo(
    () => (topProductsQuery.data?.rows ?? []).reduce((acc, row) => acc + row.unitsSold, 0),
    [topProductsQuery.data?.rows],
  )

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

  const ordersAmountBadgeText =
    orderMetricsQuery.data !== undefined && orderMetricsQuery.data !== null
      ? t('metrics.ordersAmount.total', {
          amount: formatOrderMetricsAmount(
            orderMetricsTotalTransactedAmount(orderMetricsQuery.data),
            intlLocale,
          ),
        })
      : undefined

  const usersCell = userMetricsQuery.isPending ? (
    <MetricsCardSkeleton ariaLabel={t('metrics.usersEvolution.loadingAria')} />
  ) : userMetricsQuery.isError || userMetricsQuery.data === null ? (
    <MetricsErrorCard
      message={t('metrics.usersEvolution.loadError')}
      onRetry={() => void userMetricsQuery.refetch()}
      retrying={userMetricsQuery.isFetching}
    />
  ) : (
    <UsersEvolutionCard
      variant="users"
      chartKind={chartKind}
      points={userChartPoints.length > 0 ? userChartPoints : [EMPTY_CHART_POINT]}
      badgeText={usersBadgeText}
      title={t('metrics.usersEvolution.title')}
      subtitle={t('metrics.usersEvolution.subtitleInterval', { interval: intervalLabel })}
      footnote=""
    />
  )

  const ordersEvolutionCell = orderMetricsQuery.isPending ? (
    <MetricsCardSkeleton ariaLabel={t('metrics.ordersEvolution.loadingAria')} />
  ) : orderMetricsQuery.isError || orderMetricsQuery.data === null ? (
    <MetricsErrorCard
      message={t('metrics.ordersEvolution.loadError')}
      onRetry={() => void orderMetricsQuery.refetch()}
      retrying={orderMetricsQuery.isFetching}
    />
  ) : (
    <Stack spacing={2.5}>
      <UsersEvolutionCard
        variant="orders"
        chartKind={chartKind}
        points={orderChartPoints.length > 0 ? orderChartPoints : [EMPTY_CHART_POINT]}
        badgeText={ordersBadgeText}
        title={t('metrics.ordersEvolution.title')}
        subtitle={t('metrics.ordersEvolution.subtitleInterval', { interval: intervalLabel })}
        footnote=""
      />
      <UsersEvolutionCard
        variant="orders"
        chartKind={chartKind}
        points={orderAmountChartPoints.length > 0 ? orderAmountChartPoints : [EMPTY_CHART_POINT]}
        badgeText={ordersAmountBadgeText}
        title={t('metrics.ordersAmount.title')}
        subtitle={t('metrics.ordersAmount.subtitleInterval', { interval: intervalLabel })}
        footnote=""
        formatYAxisValue={formatAmountAxis}
      />
    </Stack>
  )

  const ordersByStatusCell = orderMetricsQuery.isPending ? (
    <MetricsCardSkeleton ariaLabel={t('metrics.ordersByStatus.loadingAria')} />
  ) : orderMetricsQuery.isError || orderMetricsQuery.data === null ? (
    <MetricsErrorCard
      message={t('metrics.ordersByStatus.loadError')}
      onRetry={() => void orderMetricsQuery.refetch()}
      retrying={orderMetricsQuery.isFetching}
    />
  ) : orderStatusSlices.length === 0 ? (
    <MetricsErrorCard message={t('metrics.ordersByStatus.empty')} />
  ) : (
    <OrdersByStatusCard totalValue={orderMetricsQuery.data.totalOrdersOverall} slices={orderStatusSlices} />
  )

  const topProductsCell = topProductsQuery.isPending ? (
    <MetricsCardSkeleton ariaLabel={t('metrics.productsRanking.loadingAria')} />
  ) : topProductsQuery.isError || topProductsQuery.data === null ? (
    <MetricsErrorCard
      message={t('metrics.productsRanking.loadError')}
      onRetry={() => void topProductsQuery.refetch()}
      retrying={topProductsQuery.isFetching}
    />
  ) : rankingItems.length === 0 ? (
    <MetricsErrorCard message={t('metrics.productsRanking.empty')} />
  ) : (
    <ProductsRankingCard items={rankingItems} footnote={null} />
  )

  return (
    <Stack spacing={3} sx={{ pt: 1 }}>
      <PageHeader
        titleComponent="h1"
        eyebrow={t('metrics.page.eyebrow')}
        title={t('metrics.page.title')}
        subtitle={t('metrics.page.subtitle')}
        actions={<MetricsToolbar compact period={period} onPeriodChange={setPeriod} />}
      />

      <MetricsKpiStrip
        users={{
          loading: userMetricsQuery.isPending,
          error: userMetricsQuery.isError || userMetricsQuery.data === null,
          display: (userMetricsQuery.data?.totalUsersOverall ?? 0).toLocaleString(intlLocale),
        }}
        orders={{
          loading: orderMetricsQuery.isPending,
          error: orderMetricsQuery.isError || orderMetricsQuery.data === null,
          display: (orderMetricsQuery.data?.totalOrdersOverall ?? 0).toLocaleString(intlLocale),
        }}
        unitsSold={{
          loading: topProductsQuery.isPending,
          error: topProductsQuery.isError || topProductsQuery.data === null,
          display: totalUnitsSold.toLocaleString(intlLocale),
        }}
      />

      <Divider />

      <MetricsSection title={t('metrics.sections.growth')}>{usersCell}</MetricsSection>

      <Divider />

      <MetricsSection title={t('metrics.sections.orders')}>
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 7 }}>{ordersEvolutionCell}</Grid>
          <Grid size={{ xs: 12, lg: 5 }}>{ordersByStatusCell}</Grid>
        </Grid>
      </MetricsSection>

      <Divider />

      <MetricsSection title={t('metrics.sections.catalog')}>{topProductsCell}</MetricsSection>
    </Stack>
  )
}
