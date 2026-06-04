'use client'

import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { alpha, type Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { TablePaginationFooter } from '@/app/components/table/TablePaginationFooter'
import { OrdersTableBodySkeleton } from '@/app/components/table/order-table/ui/OrdersTableSkeleton'
import { OrdersTableHeadRow } from '@/app/components/table/order-table/ui/OrdersTableHeadRow'
import { useTranslations } from '@/app/i18n/use-translations'
import type { AdminOrderRow } from '@/app/lib/orders-gateway-response'

type StitchNamedColors = Theme['stitch']['namedColors']

function formatDate(iso: string, locale: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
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

type OrderStatusColor = 'default' | 'warning' | 'info' | 'success' | 'error' | 'primary'

function statusColor(status: string): OrderStatusColor {
  switch (status.toLowerCase()) {
    case 'pending': return 'warning'
    case 'paid': return 'info'
    case 'shipped': return 'primary'
    case 'delivered': return 'success'
    case 'cancelled': return 'error'
    default: return 'default'
  }
}

function StatusLabel({ status, t }: { status: string; t: (key: string) => string }) {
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
  bodyLoading = false,
  theme,
  nc,
  tablePaperSx,
  headCellSx,
}: OrdersTableDataProps) {
  const { t, intlLocale } = useTranslations()

  const skeletonBarSx: SxProps<Theme> = {
    bgcolor: alpha(nc.outline_variant, 0.55),
    transform: 'none',
    '&::after': {
      background: `linear-gradient(90deg, transparent, ${alpha(theme.palette.primary.main, 0.08)}, transparent)`,
    },
  }

  return (
    <TableContainer component={Paper} elevation={0} sx={tablePaperSx}>
      <Table
        aria-label={t('orders.directory.tableAriaLabel')}
        size="medium"
        aria-busy={bodyLoading}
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
              <TableRow
                key={order.id}
                hover
                sx={{
                  '&:last-of-type td': { borderBottom: 0 },
                  '& td': { borderColor: nc.outline_variant, py: 1.75 },
                }}
              >
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 800, color: nc.on_surface, fontFamily: 'monospace' }}>
                    #{order.id}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Tooltip title={order.buyerId} placement="top" arrow>
                    <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace', cursor: 'default' }}>
                      {truncateBuyerId(order.buyerId)}
                    </Typography>
                  </Tooltip>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {formatMoney(order.totalAmount)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={<StatusLabel status={order.status} t={t} />}
                    size="small"
                    color={statusColor(order.status)}
                    sx={{ fontWeight: 800, fontSize: 12, borderRadius: 999, height: 26 }}
                  />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {formatDate(order.createdAt, intlLocale)}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        )}
      </Table>
      <TablePaginationFooter
        shownCount={bodyLoading ? (rows.length > 0 ? rows.length : pageSize) : rows.length}
        totalCount={denominator}
        itemLabel={t('orders.directory.paginationItemLabel')}
        pageCount={pageCount}
        page={viewPage}
        onPageChange={onPageChange}
        paginationDisabled={bodyLoading}
      />
    </TableContainer>
  )
}
