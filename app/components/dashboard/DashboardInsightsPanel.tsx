'use client'

import { useMemo, type ReactNode } from 'react'

import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded'
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'
import PaymentsRounded from '@mui/icons-material/PaymentsRounded'
import PeopleRounded from '@mui/icons-material/PeopleRounded'
import PieChartOutlineRounded from '@mui/icons-material/PieChartOutlineRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'
import TrendingUpRounded from '@mui/icons-material/TrendingUpRounded'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme, type Theme } from '@mui/material/styles'
import { useQueries } from '@tanstack/react-query'
import Link from 'next/link'

import { useDashboardOrderMetrics } from '@/app/components/dashboard/use-dashboard-order-metrics'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'
import { bffJson } from '@/app/lib/api/bff-json'
import { dashboardMetricsParams } from '@/app/lib/dashboard-metrics-params'
import { formatMarketplaceAmount } from '@/app/lib/marketplace-currency'
import {
  formatOrderMetricsAmount,
  orderMetricsToStatusSlices,
  orderMetricsTotalTransactedAmount,
} from '@/app/lib/order-metrics-gateway-response'
import { orderStatusTone, translateOrderStatus } from '@/app/lib/orders/order-status-format'
import {
  bffAdminTopProductsMetricsPath,
  bffAdminUserMetricsPath,
} from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import { parseTopProductsGatewayResponse } from '@/app/lib/top-products-gateway-response'
import { softStatusChipColors } from '@/app/lib/ui/status-chip-colors'
import { parseUserMetricsGatewayResponse } from '@/app/lib/user-metrics-gateway-response'

type InsightAccent = 'tertiary' | 'primary' | 'secondary'

function accentHex(theme: Theme, accent: InsightAccent): string {
  const nc = theme.stitch.namedColors
  if (accent === 'tertiary') return nc.tertiary
  if (accent === 'secondary') return nc.secondary
  return nc.primary
}

function InsightStat({
  label,
  value,
  loading,
  icon,
  accent,
}: {
  label: string
  value: string
  loading: boolean
  icon: ReactNode
  accent: InsightAccent
}) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const color = accentHex(theme, accent)
  const radius = Math.round(bazaarStitchCardBorderRadiusPx * 0.85)

  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        position: 'relative',
        overflow: 'hidden',
        p: 1.75,
        borderRadius: `${radius}px`,
        border: `1px solid ${alpha(color, theme.palette.mode === 'dark' ? 0.28 : 0.18)}`,
        bgcolor: nc.surface_container_lowest,
        backgroundImage: `linear-gradient(145deg, ${alpha(color, theme.palette.mode === 'dark' ? 0.14 : 0.08)}, ${alpha(nc.surface_container, theme.palette.mode === 'dark' ? 0.35 : 0.55)})`,
        boxShadow: `0 14px 28px ${alpha(nc.inverse_surface, theme.palette.mode === 'dark' ? 0.12 : 0.05)}`,
        '&::before': {
          content: '""',
          position: 'absolute',
          insetInline: 0,
          top: 0,
          height: 3,
          background: `linear-gradient(90deg, ${alpha(color, 0.95)}, ${alpha(color, 0.15)})`,
        },
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <Box
          aria-hidden
          sx={{
            width: 36,
            height: 36,
            borderRadius: `${Math.round(radius * 0.75)}px`,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            color,
            bgcolor: alpha(color, theme.palette.mode === 'dark' ? 0.18 : 0.12),
            border: `1px solid ${alpha(color, theme.palette.mode === 'dark' ? 0.35 : 0.2)}`,
            '& svg': { fontSize: 20 },
          }}
        >
          {icon}
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: nc.on_surface_variant, display: 'block', mb: 0.35 }}>
            {label}
          </Typography>
          {loading ? (
            <Skeleton width="72%" height={30} animation="wave" />
          ) : (
            <Typography
              variant="h5"
              sx={{ fontWeight: 900, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}
            >
              {value}
            </Typography>
          )}
        </Box>
      </Stack>
    </Box>
  )
}

function InsightSection({
  title,
  icon,
  children,
}: {
  title: string
  icon: ReactNode
  children: ReactNode
}) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const radius = Math.round(bazaarStitchCardBorderRadiusPx * 0.75)

  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        p: 2,
        borderRadius: `${radius}px`,
        bgcolor: alpha(nc.surface_container, theme.palette.mode === 'dark' ? 0.35 : 0.5),
        border: `1px solid ${alpha(nc.outline_variant, 0.32)}`,
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <Box sx={{ color: nc.primary, display: 'flex', '& svg': { fontSize: 18 } }} aria-hidden>
          {icon}
        </Box>
        <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: nc.on_surface_variant }}>
          {title}
        </Typography>
      </Stack>
      {children}
    </Box>
  )
}

function rankAccent(theme: Theme, rank: number): string {
  const nc = theme.stitch.namedColors
  if (rank === 1) return nc.secondary
  if (rank === 2) return nc.tertiary
  return alpha(nc.on_surface_variant, theme.palette.mode === 'dark' ? 0.85 : 0.65)
}

export function DashboardInsightsPanel() {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, intlLocale } = useTranslations()
  const params = useMemo(() => dashboardMetricsParams(), [])

  const orderMetricsQuery = useDashboardOrderMetrics()

  const [userQuery, topProductsQuery] = useQueries({
    queries: [
      {
        queryKey: adminQueryKeys.dashboardUserMetrics(params.startDate, params.endDate, params.interval),
        queryFn: async ({ signal }) => parseUserMetricsGatewayResponse(await bffJson(bffAdminUserMetricsPath(params), signal)),
        staleTime: 60_000,
        retry: false,
      },
      {
        queryKey: adminQueryKeys.dashboardTopProducts(params.startDate, params.endDate),
        queryFn: async ({ signal }) =>
          parseTopProductsGatewayResponse(
            await bffJson(bffAdminTopProductsMetricsPath({ ...params, page: 1, pageSize: 3 }), signal),
          ),
        staleTime: 60_000,
        retry: false,
      },
    ],
  })

  const loading = userQuery.isPending || orderMetricsQuery.isPending || topProductsQuery.isPending
  const hasError =
    userQuery.isError ||
    orderMetricsQuery.isError ||
    topProductsQuery.isError ||
    userQuery.data === null ||
    orderMetricsQuery.data === null ||
    topProductsQuery.data === null

  const translateStatus = useMemo(
    () => (status: string) => translateOrderStatus(status, t),
    [t],
  )

  const statusSlices = useMemo(() => {
    if (!orderMetricsQuery.data?.countsByStatus) return []
    return orderMetricsToStatusSlices(orderMetricsQuery.data, translateStatus).slice(0, 4)
  }, [orderMetricsQuery.data, translateStatus])

  const topProducts = useMemo(
    () => topProductsQuery.data?.rows.slice(0, 3) ?? [],
    [topProductsQuery.data?.rows],
  )
  const maxUnitsSold = useMemo(
    () => Math.max(1, ...topProducts.map((row) => row.unitsSold)),
    [topProducts],
  )

  const usersValue = (userQuery.data?.totalUsersOverall ?? 0).toLocaleString(intlLocale)
  const ordersValue = (orderMetricsQuery.data?.totalOrdersOverall ?? 0).toLocaleString(intlLocale)
  const amountValue = orderMetricsQuery.data
    ? formatOrderMetricsAmount(orderMetricsTotalTransactedAmount(orderMetricsQuery.data), intlLocale)
    : formatMarketplaceAmount(0, intlLocale)

  return (
    <Card
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.2 : 0.5)}`,
        bgcolor: nc.surface_container_lowest,
        height: '100%',
        boxShadow: theme.stitch.editorialShadow,
        position: 'relative',
        overflow: 'hidden',
        backgroundImage: `linear-gradient(180deg, ${alpha(nc.primary, theme.palette.mode === 'dark' ? 0.06 : 0.03)}, transparent 120px)`,
        '&::before': {
          content: '""',
          position: 'absolute',
          insetInline: 0,
          top: 0,
          height: 3,
          background: `linear-gradient(90deg, ${alpha(nc.primary, 0.85)}, ${alpha(nc.tertiary, 0.35)}, transparent)`,
        },
      }}
    >
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ mb: 2.25 }}>
          <Stack spacing={0.5} sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <TrendingUpRounded sx={{ fontSize: 20, color: nc.primary }} aria-hidden />
              <Typography variant="overline" sx={{ fontWeight: 900, letterSpacing: '0.14em', color: nc.primary }}>
                {t('dashboard.insights.title')}
              </Typography>
              <Chip
                size="small"
                label={t('dashboard.insights.periodBadge')}
                sx={{
                  height: 22,
                  fontWeight: 900,
                  borderRadius: 999,
                  bgcolor: alpha(nc.primary, theme.palette.mode === 'dark' ? 0.16 : 0.1),
                  color: nc.primary,
                  border: `1px solid ${alpha(nc.primary, 0.22)}`,
                }}
              />
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {t('dashboard.insights.subtitle')}
            </Typography>
          </Stack>
        </Stack>

        {hasError && !loading ? (
          <Typography variant="body2" color="error.main" sx={{ fontWeight: 700 }}>
            {t('dashboard.insights.loadError')}
          </Typography>
        ) : (
          <Stack spacing={2.25}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
              <InsightStat
                label={t('dashboard.insights.usersLabel')}
                value={usersValue}
                loading={loading}
                icon={<PeopleRounded aria-hidden />}
                accent="tertiary"
              />
              <InsightStat
                label={t('dashboard.insights.ordersLabel')}
                value={ordersValue}
                loading={loading}
                icon={<ReceiptLongRounded aria-hidden />}
                accent="primary"
              />
              <InsightStat
                label={t('dashboard.insights.amountLabel')}
                value={amountValue}
                loading={loading}
                icon={<PaymentsRounded aria-hidden />}
                accent="secondary"
              />
            </Stack>

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
              <InsightSection title={t('dashboard.insights.ordersByStatus')} icon={<PieChartOutlineRounded aria-hidden />}>
                {loading ? (
                  <Stack spacing={2.25}>
                    <Skeleton variant="rounded" height={26} animation="wave" />
                    <Skeleton variant="rounded" height={6} animation="wave" />
                    <Skeleton variant="rounded" height={26} animation="wave" />
                    <Skeleton variant="rounded" height={6} animation="wave" />
                  </Stack>
                ) : statusSlices.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    {t('dashboard.insights.noStatusData')}
                  </Typography>
                ) : (
                  <Stack spacing={2.25} sx={{ pt: 0.25 }}>
                    {statusSlices.map((slice) => {
                      const tone = orderStatusTone(slice.statusKey)
                      const chipColors = softStatusChipColors(theme, tone)
                      return (
                        <Box key={slice.statusKey} sx={{ pb: 0.25 }}>
                          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 0.85 }}>
                            <Chip
                              size="small"
                              label={slice.label}
                              sx={{
                                height: 24,
                                fontWeight: 800,
                                borderRadius: 999,
                                ...chipColors,
                              }}
                            />
                            <Typography variant="caption" sx={{ fontWeight: 900, color: nc.on_surface_variant, fontVariantNumeric: 'tabular-nums' }}>
                              {slice.count.toLocaleString(intlLocale)} · {Math.round(slice.percent)}%
                            </Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={slice.percent}
                            aria-hidden
                            sx={{
                              height: 6,
                              borderRadius: 999,
                              bgcolor: alpha(chipColors.color, theme.palette.mode === 'dark' ? 0.12 : 0.08),
                              '& .MuiLinearProgress-bar': {
                                borderRadius: 999,
                                bgcolor: chipColors.color,
                              },
                            }}
                          />
                        </Box>
                      )
                    })}
                  </Stack>
                )}
              </InsightSection>

              <InsightSection title={t('dashboard.insights.topProducts')} icon={<Inventory2Rounded aria-hidden />}>
                {loading ? (
                  <Stack spacing={1.25}>
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} variant="rounded" height={52} animation="wave" sx={{ borderRadius: 2 }} />
                    ))}
                  </Stack>
                ) : topProducts.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    {t('dashboard.insights.noTopProducts')}
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {topProducts.map((row, index) => {
                      const rank = index + 1
                      const rankColor = rankAccent(theme, rank)
                      const widthPct = (100 * row.unitsSold) / maxUnitsSold

                      return (
                        <Box
                          key={`${row.productId}-${index}`}
                          component={Link}
                          href={`/productos/${encodeURIComponent(row.productId)}`}
                          sx={{
                            display: 'block',
                            textDecoration: 'none',
                            color: 'inherit',
                            p: 1.25,
                            borderRadius: 2,
                            border: `1px solid ${alpha(nc.outline_variant, 0.28)}`,
                            bgcolor: alpha(nc.surface_container_lowest, theme.palette.mode === 'dark' ? 0.45 : 0.75),
                            transition: 'border-color 140ms ease, transform 140ms ease, box-shadow 140ms ease',
                            '&:hover': {
                              borderColor: alpha(nc.primary, 0.35),
                              transform: 'translateY(-1px)',
                              boxShadow: `0 10px 24px ${alpha(nc.primary, theme.palette.mode === 'dark' ? 0.12 : 0.08)}`,
                            },
                          }}
                        >
                          <Stack direction="row" spacing={1.25} alignItems="center">
                            <Box
                              aria-hidden
                              sx={{
                                width: 28,
                                height: 28,
                                borderRadius: 999,
                                flexShrink: 0,
                                display: 'grid',
                                placeItems: 'center',
                                fontWeight: 900,
                                fontSize: 12,
                                color: rank === 1 ? nc.on_secondary : nc.on_surface,
                                bgcolor: alpha(rankColor, rank === 1 ? 0.95 : theme.palette.mode === 'dark' ? 0.22 : 0.14),
                                border: `1px solid ${alpha(rankColor, 0.35)}`,
                              }}
                            >
                              {rank}
                            </Box>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                                <Typography variant="body2" noWrap sx={{ fontWeight: 800 }}>
                                  {row.title}
                                </Typography>
                                <Typography variant="caption" sx={{ fontWeight: 900, color: nc.on_surface_variant, flexShrink: 0 }}>
                                  {t('dashboard.insights.unitsSold', { count: row.unitsSold.toLocaleString(intlLocale) })}
                                </Typography>
                              </Stack>
                              <LinearProgress
                                variant="determinate"
                                value={widthPct}
                                aria-hidden
                                sx={{
                                  mt: 0.75,
                                  height: 5,
                                  borderRadius: 999,
                                  bgcolor: alpha(nc.outline_variant, 0.25),
                                  '& .MuiLinearProgress-bar': {
                                    borderRadius: 999,
                                    bgcolor: rankColor,
                                  },
                                }}
                              />
                            </Box>
                            <ArrowForwardRounded sx={{ fontSize: 18, color: nc.on_surface_variant, opacity: 0.55, flexShrink: 0 }} aria-hidden />
                          </Stack>
                        </Box>
                      )
                    })}
                  </Stack>
                )}
              </InsightSection>
            </Stack>
          </Stack>
        )}
      </CardContent>
    </Card>
  )
}
