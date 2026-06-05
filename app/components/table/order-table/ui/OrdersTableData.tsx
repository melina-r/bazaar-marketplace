'use client'

import VisibilityRounded from '@mui/icons-material/VisibilityRounded'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { alpha, type Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { EntityAvatar } from '@/app/components/EntityAvatar'
import { MobileRecordCard } from '@/app/components/table/MobileRecordCard'
import { mobileFooterWrapperSx, tableBodyRowSx } from '@/app/components/table/table-styles'
import { TablePaginationFooter } from '@/app/components/table/TablePaginationFooter'
import { OrdersTableBodySkeleton } from '@/app/components/table/order-table/ui/OrdersTableSkeleton'
import { OrdersTableHeadRow } from '@/app/components/table/order-table/ui/OrdersTableHeadRow'
import { useTranslations } from '@/app/i18n/use-translations'
import type { AdminOrderRow } from '@/app/lib/orders-gateway-response'
import { orderStatusTone } from '@/app/lib/orders/order-status-format'
import type { SellerProfileSummary } from '@/app/lib/products/product-seller-profiles'
import { dateFromGatewayAdminIso } from '@/app/lib/gateway/date-from-gateway-admin-iso'
import { softStatusChipColors } from '@/app/lib/ui/status-chip-colors'

type StitchNamedColors = Theme['stitch']['namedColors']

function formatDate(iso: string, locale: string): string {
  if (!iso) return '—'
  const d = dateFromGatewayAdminIso(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return '—'
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(amount)
}

function truncateBuyerId(uid: string): string {
  if (uid.length <= 14) return uid
  return `${uid.slice(0, 8)}…${uid.slice(-4)}`
}

function StatusLabel({ status, t }: { status: string; t: ReturnType<typeof useTranslations>['t'] }) {
  const knownStatuses: Record<string, string> = {
    pending: t('orders.status.pending'),
    paid: t('orders.status.paid'),
    shipped: t('orders.status.shipped'),
    delivered: t('orders.status.delivered'),
    cancelled: t('orders.status.cancelled'),
  }
  return knownStatuses[status.toLowerCase()] ?? status
}

export type OrdersTableDataProps = {
  rows: AdminOrderRow[]
  pageSize: number
  pageCount: number
  viewPage: number
  denominator: number
  onPageChange: (page: number) => void
  /** Perfiles del comprador resueltos por `buyerId` (userId o id numérico del perfil). */
  buyerProfiles?: Map<string, SellerProfileSummary>
  /** Navegación al detalle de la orden. */
  onViewDetail?: (orderId: string) => void
  bodyLoading?: boolean
  theme: Theme
  nc: StitchNamedColors
  tablePaperSx: SxProps<Theme>
  headCellSx: SxProps<Theme>
}

export function OrdersTableData({
  rows,
  pageSize,
  pageCount,
  viewPage,
  denominator,
  onPageChange,
  buyerProfiles,
  onViewDetail,
  bodyLoading = false,
  theme,
  nc,
  tablePaperSx,
  headCellSx,
}: OrdersTableDataProps) {
  const { t, intlLocale } = useTranslations()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true })

  const skeletonBarSx: SxProps<Theme> = {
    bgcolor: alpha(nc.outline_variant, 0.55),
    transform: 'none',
    '&::after': {
      background: `linear-gradient(90deg, transparent, ${alpha(theme.palette.primary.main, 0.08)}, transparent)`,
    },
  }

  const renderBuyer = (order: AdminOrderRow) => {
    const profile = buyerProfiles?.get(order.buyerId)
    return (
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
        <EntityAvatar src={profile?.avatarUrl} name={profile?.displayName ?? order.buyerId} dotColor={nc.tertiary} size={40} />
        <Stack spacing={0.25} sx={{ minWidth: 0 }}>
          {profile ? (
            <>
              <Typography sx={{ fontFamily: theme.typography.subtitle1.fontFamily, fontWeight: 700, letterSpacing: '-0.02em' }}>
                {profile.displayName}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem', wordBreak: 'break-word' }}>
                {profile.username ? `@${profile.username}` : profile.email ?? order.buyerId}
              </Typography>
            </>
          ) : (
            <Tooltip title={order.buyerId} placement="top" arrow>
              <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace', cursor: 'default', wordBreak: 'break-word' }}>
                {truncateBuyerId(order.buyerId)}
              </Typography>
            </Tooltip>
          )}
        </Stack>
      </Stack>
    )
  }

  const renderStatusChip = (status: string) => (
    <Chip
      label={<StatusLabel status={status} t={t} />}
      size="small"
      sx={{ fontWeight: 800, fontSize: 12, borderRadius: 999, height: 26, ...softStatusChipColors(theme, orderStatusTone(status)) }}
    />
  )

  const footer = (
    <TablePaginationFooter
      shownCount={bodyLoading ? (rows.length > 0 ? rows.length : pageSize) : rows.length}
      totalCount={denominator}
      itemLabel={t('orders.directory.paginationItemLabel')}
      pageCount={pageCount}
      page={viewPage}
      onPageChange={onPageChange}
      paginationDisabled={bodyLoading}
    />
  )

  if (isMobile) {
    return (
      <Box aria-busy={bodyLoading}>
        <Stack spacing={1.5}>
          {bodyLoading
            ? Array.from({ length: Math.max(1, Math.min(pageSize, 4)) }).map((_, i) => (
                <MobileRecordCard
                  key={`sk-${i}`}
                  header={
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Skeleton variant="circular" width={40} height={40} sx={skeletonBarSx} />
                      <Skeleton variant="text" width="50%" height={18} sx={skeletonBarSx} />
                    </Stack>
                  }
                  fields={[
                    { label: t('orders.table.columns.total'), value: <Skeleton variant="text" width={80} height={16} sx={skeletonBarSx} /> },
                    { label: t('orders.table.columns.date'), value: <Skeleton variant="text" width={90} height={16} sx={skeletonBarSx} /> },
                  ]}
                />
              ))
            : rows.map((order) => (
                <MobileRecordCard
                  key={order.id}
                  header={
                    <Stack direction="row" spacing={1.5} alignItems="flex-start" justifyContent="space-between">
                      <Box sx={{ minWidth: 0, flex: 1 }}>{renderBuyer(order)}</Box>
                      {renderStatusChip(order.status)}
                    </Stack>
                  }
                  fields={[
                    {
                      label: t('orders.table.columns.id'),
                      value: (
                        <Typography variant="body2" sx={{ fontWeight: 800, fontFamily: 'monospace' }}>
                          #{order.id}
                        </Typography>
                      ),
                    },
                    {
                      label: t('orders.table.columns.total'),
                      value: (
                        <Typography variant="body2" sx={{ fontWeight: 800 }}>
                          {formatMoney(order.totalAmount)}
                        </Typography>
                      ),
                    },
                    { label: t('orders.table.columns.date'), value: formatDate(order.createdAt, intlLocale) },
                  ]}
                  actions={
                    <Button
                      type="button"
                      fullWidth
                      variant="outlined"
                      color="primary"
                      startIcon={<VisibilityRounded fontSize="small" aria-hidden />}
                      onClick={() => onViewDetail?.(order.id)}
                      sx={{ fontWeight: 800, borderRadius: 2, textTransform: 'none' }}
                    >
                      {t('orders.table.viewDetail')}
                    </Button>
                  }
                />
              ))}
        </Stack>
        <Box sx={mobileFooterWrapperSx(theme)}>{footer}</Box>
      </Box>
    )
  }

  return (
    <Box>
      <TableContainer component={Paper} elevation={0} sx={tablePaperSx}>
      <Table
        aria-label={t('orders.directory.tableAriaLabel')}
        size="medium"
        aria-busy={bodyLoading}
        sx={{ minWidth: 720 }}
      >
        <TableHead>
          <OrdersTableHeadRow headCellSx={headCellSx} />
        </TableHead>
        {bodyLoading ? (
          <OrdersTableBodySkeleton
            nc={nc}
            skeletonBarSx={skeletonBarSx}
            rowCount={Math.max(1, pageSize)}
          />
        ) : (
          <TableBody>
            {rows.map((order) => (
              <TableRow key={order.id} hover sx={tableBodyRowSx(theme)}>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 800, color: nc.on_surface, fontFamily: 'monospace' }}>
                    #{order.id}
                  </Typography>
                </TableCell>
                <TableCell>{renderBuyer(order)}</TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {formatMoney(order.totalAmount)}
                  </Typography>
                </TableCell>
                <TableCell>{renderStatusChip(order.status)}</TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {formatDate(order.createdAt, intlLocale)}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Tooltip title={t('orders.table.viewDetail')} placement="top" arrow>
                    <IconButton
                      type="button"
                      size="small"
                      color="primary"
                      onClick={() => onViewDetail?.(order.id)}
                      aria-label={t('orders.table.viewDetail')}
                    >
                      <VisibilityRounded fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        )}
      </Table>
        {footer}
      </TableContainer>
    </Box>
  )
}
