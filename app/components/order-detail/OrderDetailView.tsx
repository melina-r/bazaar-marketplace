'use client'

import ArrowBack from '@mui/icons-material/ArrowBack'
import HistoryRounded from '@mui/icons-material/HistoryRounded'
import LocalShippingRounded from '@mui/icons-material/LocalShippingRounded'
import PersonRounded from '@mui/icons-material/PersonRounded'
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { alpha, useTheme, type Theme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'
import type { TranslationKey } from '@/app/i18n/messages/types'
import type {
  OrderDetailData,
  OrderFulfillment,
  OrderHistoryEvent,
  OrderItem,
} from '@/app/components/order-detail/order-detail-types'
import {
  isKnownOrderStatusKey,
  orderStatusTone,
} from '@/app/lib/orders/order-status-format'
import { softStatusChipColors } from '@/app/lib/ui/status-chip-colors'

function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return '—'
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(amount)
}

function formatDateTime(iso: string, locale: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(d)
}

const sectionSx = (theme: Theme) => {
  const nc = theme.stitch.namedColors
  return {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    border: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
    bgcolor: nc.surface_container_lowest,
    boxShadow: theme.stitch.editorialShadow,
    p: { xs: 2, sm: 2.5 },
  }
}

const sectionTitleSx = {
  fontWeight: 900,
  letterSpacing: '-0.02em',
}

const eyebrowSx = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.2em',
  color: 'primary.main',
}

function useStatusLabel() {
  const { t } = useTranslations()
  return (status: string): string => {
    const normalized = status.trim().toLowerCase()
    if (isKnownOrderStatusKey(normalized)) {
      return t(`orders.status.${normalized}` as TranslationKey)
    }
    return status
  }
}

function OrderStatusChip({ status }: { status: string }) {
  const theme = useTheme()
  const statusLabel = useStatusLabel()
  return (
    <Chip
      label={statusLabel(status)}
      size="small"
      sx={{
        fontWeight: 800,
        fontSize: 12,
        borderRadius: 999,
        height: 26,
        ...softStatusChipColors(theme, orderStatusTone(status)),
      }}
    />
  )
}

type MetaItemProps = { icon: React.ReactNode; label: string; value: string; mono?: boolean }

function MetaItem({ icon, label, value, mono = false }: MetaItemProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  return (
    <Stack direction="row" spacing={1.25} alignItems="flex-start" sx={{ minWidth: 0 }}>
      <Box sx={{ color: nc.on_surface_variant, mt: 0.25, flexShrink: 0 }}>{icon}</Box>
      <Stack spacing={0.25} sx={{ minWidth: 0 }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase' }}
        >
          {label}
        </Typography>
        <Typography
          variant="body2"
          sx={{ fontWeight: 600, wordBreak: 'break-word', ...(mono ? { fontFamily: 'monospace' } : {}) }}
        >
          {value}
        </Typography>
      </Stack>
    </Stack>
  )
}

function OrderItemsSection({ items }: { items: OrderItem[] }) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  const headCellSx = {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    color: 'text.secondary',
    borderBottom: `1px solid ${nc.outline_variant}`,
    py: 1,
  }

  return (
    <Box component="section" aria-label={t('orders.detail.items.title')} sx={sectionSx(theme)}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <ReceiptLongRounded sx={{ fontSize: 20, color: theme.palette.primary.main }} aria-hidden />
          <Typography variant="h6" sx={sectionTitleSx}>
            {t('orders.detail.items.title')}
          </Typography>
        </Stack>

        {items.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            {t('orders.detail.items.empty')}
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small" aria-label={t('orders.detail.items.title')} sx={{ minWidth: 560 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={headCellSx}>{t('orders.detail.items.columns.product')}</TableCell>
                  <TableCell sx={headCellSx}>{t('orders.detail.items.columns.seller')}</TableCell>
                  <TableCell sx={headCellSx} align="right">{t('orders.detail.items.columns.quantity')}</TableCell>
                  <TableCell sx={headCellSx} align="right">{t('orders.detail.items.columns.unitPrice')}</TableCell>
                  <TableCell sx={headCellSx} align="right">{t('orders.detail.items.columns.subtotal')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id} sx={{ '&:last-of-type td': { borderBottom: 0 } }}>
                    <TableCell sx={{ borderColor: nc.outline_variant }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {item.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                        {item.productId}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ borderColor: nc.outline_variant }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                        {item.sellerId}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ borderColor: nc.outline_variant, fontWeight: 700 }}>
                      {item.quantity}
                    </TableCell>
                    <TableCell align="right" sx={{ borderColor: nc.outline_variant }}>
                      {formatMoney(item.unitPrice)}
                    </TableCell>
                    <TableCell align="right" sx={{ borderColor: nc.outline_variant, fontWeight: 800 }}>
                      {formatMoney(item.unitPrice * item.quantity)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Stack>
    </Box>
  )
}

function FulfillmentsSection({ fulfillments }: { fulfillments: OrderFulfillment[] }) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, intlLocale } = useTranslations()

  return (
    <Box component="section" aria-label={t('orders.detail.fulfillments.title')} sx={sectionSx(theme)}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <LocalShippingRounded sx={{ fontSize: 20, color: theme.palette.primary.main }} aria-hidden />
          <Typography variant="h6" sx={sectionTitleSx}>
            {t('orders.detail.fulfillments.title')}
          </Typography>
        </Stack>

        {fulfillments.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            {t('orders.detail.fulfillments.empty')}
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {fulfillments.map((f) => (
              <Stack
                key={f.id}
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                justifyContent="space-between"
                sx={{
                  p: 1.5,
                  borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
                  border: `1px solid ${alpha(nc.outline_variant, 0.45)}`,
                  bgcolor: alpha(nc.surface_container, 0.35),
                }}
              >
                <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                    <OrderStatusChip status={f.status} />
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                      {t('orders.detail.fulfillments.seller')}: {f.sellerId}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {t('orders.detail.fulfillments.tracking')}:{' '}
                    {f.trackingCode?.trim() ? f.trackingCode : t('orders.detail.fulfillments.noTracking')}
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  {t('orders.detail.fulfillments.updatedAt')}: {formatDateTime(f.updatedAt, intlLocale)}
                </Typography>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    </Box>
  )
}

function HistoryRow({ event, isLast }: { event: OrderHistoryEvent; isLast: boolean }) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t, intlLocale } = useTranslations()

  const levelLabel =
    event.level.trim().toLowerCase() === 'fulfillment'
      ? t('orders.detail.history.levelFulfillment')
      : t('orders.detail.history.levelOrder')

  return (
    <Stack direction="row" spacing={0} sx={{ position: 'relative' }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mr: 2, flexShrink: 0 }}>
        <Box
          aria-hidden
          sx={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            bgcolor: nc.primary,
            border: `2px solid ${alpha(nc.primary, 0.35)}`,
            mt: 0.5,
            flexShrink: 0,
          }}
        />
        {!isLast && (
          <Box aria-hidden sx={{ width: 2, flex: 1, minHeight: 28, bgcolor: alpha(nc.outline_variant, 0.55), mt: 0.5 }} />
        )}
      </Box>

      <Stack spacing={0.5} sx={{ pb: isLast ? 0 : 2.5, flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <Chip
            label={levelLabel}
            size="small"
            variant="outlined"
            sx={{ height: 20, fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}
          />
          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
            {event.fromStatus?.trim() ? (
              <>
                <OrderStatusChip status={event.fromStatus} />
                <Typography component="span" variant="caption" sx={{ fontWeight: 800, color: nc.on_surface_variant }} aria-hidden>
                  {t('orders.detail.history.arrowSeparator')}
                </Typography>
              </>
            ) : null}
            <OrderStatusChip status={event.toStatus} />
          </Stack>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          <Typography variant="caption" color="text.secondary">
            {formatDateTime(event.createdAt, intlLocale)}
          </Typography>
          <Typography variant="caption" sx={{ color: nc.on_surface_variant }}>
            {t('orders.detail.history.actorPrefix')}{' '}
            {event.actorId?.trim() ? event.actorId : t('orders.detail.history.noActor')}
            {event.actorType?.trim() ? ` (${event.actorType})` : ''}
          </Typography>
        </Stack>
      </Stack>
    </Stack>
  )
}

function HistorySection({ events }: { events: OrderHistoryEvent[] }) {
  const theme = useTheme()
  const { t } = useTranslations()

  return (
    <Box component="section" aria-label={t('orders.detail.history.title')} sx={sectionSx(theme)}>
      <Stack spacing={2.5}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <HistoryRounded sx={{ fontSize: 20, color: theme.palette.primary.main }} aria-hidden />
          <Stack spacing={0.25}>
            <Typography variant="h6" sx={sectionTitleSx}>
              {t('orders.detail.history.title')}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('orders.detail.history.subtitle')}
            </Typography>
          </Stack>
        </Stack>

        {events.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            {t('orders.detail.history.empty')}
          </Typography>
        ) : (
          <Stack>
            {events.map((event, i) => (
              <HistoryRow key={`${event.createdAt}-${event.level}-${i}`} event={event} isLast={i === events.length - 1} />
            ))}
          </Stack>
        )}
      </Stack>
    </Box>
  )
}

function OrderDetailSkeleton() {
  const theme = useTheme()
  return (
    <Stack spacing={2.5}>
      <Box sx={sectionSx(theme)}>
        <Stack spacing={1.5}>
          <Skeleton variant="text" width={120} height={16} />
          <Skeleton variant="text" width={200} height={36} />
          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} variant="rounded" width={140} height={42} />
            ))}
          </Stack>
        </Stack>
      </Box>
      <Box sx={sectionSx(theme)}>
        <Skeleton variant="rounded" width="100%" height={160} />
      </Box>
    </Stack>
  )
}

export type OrderDetailViewProps = {
  order?: OrderDetailData
  events?: OrderHistoryEvent[]
  loading?: boolean
  error?: boolean
  onBack?: () => void
}

export function OrderDetailView({ order, events = [], loading = false, error = false, onBack }: OrderDetailViewProps) {
  const theme = useTheme()
  const { t, intlLocale } = useTranslations()

  const backButton = onBack ? (
    <Button
      type="button"
      variant="text"
      startIcon={<ArrowBack aria-hidden />}
      onClick={onBack}
      sx={{ alignSelf: 'flex-start', fontWeight: 700, textTransform: 'none' }}
    >
      {t('orders.detail.back')}
    </Button>
  ) : null

  if (loading) {
    return (
      <Box sx={{ width: '100%', py: { xs: 2, sm: 3 } }} aria-busy="true" aria-label={t('orders.detail.loadingAria')}>
        <Stack spacing={2.5}>
          {backButton}
          <OrderDetailSkeleton />
        </Stack>
      </Box>
    )
  }

  if (error || !order) {
    return (
      <Box sx={{ width: '100%', py: { xs: 2, sm: 3 } }}>
        <Stack spacing={2.5}>
          {backButton}
          <Alert severity="warning" variant="outlined" sx={{ borderRadius: `${bazaarStitchCardBorderRadiusPx}px` }}>
            {t('orders.detail.loadError')}
          </Alert>
        </Stack>
      </Box>
    )
  }

  return (
    <Box sx={{ width: '100%', py: { xs: 2, sm: 3 } }}>
      <Stack spacing={2.5} sx={{ maxWidth: 1100, mx: 'auto' }}>
        {backButton}

        <Box component="header" sx={sectionSx(theme)}>
          <Stack spacing={1.5}>
            <Typography component="span" sx={eyebrowSx}>
              {t('orders.detail.eyebrow')}
            </Typography>
            <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
              <Typography component="h1" variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.03em' }}>
                {t('orders.detail.title', { id: order.id })}
              </Typography>
              <OrderStatusChip status={order.status} />
            </Stack>

            <Divider sx={{ borderColor: alpha(theme.stitch.namedColors.outline_variant, 0.55) }} />

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' },
                gap: 2,
              }}
            >
              <MetaItem
                icon={<ReceiptLongRounded sx={{ fontSize: 18 }} aria-hidden />}
                label={t('orders.detail.summary.total')}
                value={formatMoney(order.totalAmount)}
              />
              <MetaItem
                icon={<PersonRounded sx={{ fontSize: 18 }} aria-hidden />}
                label={t('orders.detail.summary.buyer')}
                value={order.buyerId}
                mono
              />
              <MetaItem
                icon={<HistoryRounded sx={{ fontSize: 18 }} aria-hidden />}
                label={t('orders.detail.summary.createdAt')}
                value={formatDateTime(order.createdAt, intlLocale)}
              />
              <MetaItem
                icon={<HistoryRounded sx={{ fontSize: 18 }} aria-hidden />}
                label={t('orders.detail.summary.updatedAt')}
                value={formatDateTime(order.updatedAt, intlLocale)}
              />
            </Box>

            <MetaItem
              icon={<LocalShippingRounded sx={{ fontSize: 18 }} aria-hidden />}
              label={t('orders.detail.summary.shippingAddress')}
              value={order.shippingAddress?.trim() ? order.shippingAddress : t('orders.detail.summary.noShippingAddress')}
            />
          </Stack>
        </Box>

        <OrderItemsSection items={order.items} />
        <FulfillmentsSection fulfillments={order.fulfillments} />
        <HistorySection events={events} />
      </Stack>
    </Box>
  )
}
