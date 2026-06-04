'use client'

import Stack from '@mui/material/Stack'
import { useTheme } from '@mui/material/styles'

import { OrdersTableData } from '@/app/components/table/order-table/ui/OrdersTableData'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import type { AdminOrderRow } from '@/app/lib/orders-gateway-response'
import type { SellerProfileSummary } from '@/app/lib/products/product-seller-profiles'

export type OrdersTableProps = {
  rows: AdminOrderRow[]
  pageSize: number
  pageCount: number
  viewPage: number
  denominator: number
  onPageChange: (page: number) => void
  buyerProfiles?: Map<string, SellerProfileSummary>
  onViewDetail?: (orderId: string) => void
  bodyLoading?: boolean
}

/**
 * Tabla "pura" de órdenes (sin toolbar): render + paginado.
 * El toolbar y filtros viven en `OrdersDirectory`.
 */
export function OrdersTable({
  rows,
  pageSize,
  pageCount,
  viewPage,
  denominator,
  onPageChange,
  buyerProfiles,
  onViewDetail,
  bodyLoading = false,
}: OrdersTableProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const headCellSx = {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase' as const,
    color: 'primary.main',
    bgcolor: nc.surface_container,
    borderBottom: `1px solid ${nc.outline_variant}`,
    py: 1.75,
    fontFamily: theme.typography.button.fontFamily,
  }

  const tablePaperSx = {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    boxShadow: theme.stitch.editorialShadow,
    bgcolor: nc.surface_container_lowest,
    border: `1px solid ${nc.outline_variant}`,
    overflow: 'hidden' as const,
  }

  return (
    <Stack spacing={2}>
      <OrdersTableData
        rows={rows}
        pageSize={pageSize}
        pageCount={pageCount}
        viewPage={viewPage}
        denominator={denominator}
        onPageChange={onPageChange}
        buyerProfiles={buyerProfiles}
        onViewDetail={onViewDetail}
        bodyLoading={bodyLoading}
        theme={theme}
        nc={nc}
        tablePaperSx={tablePaperSx}
        headCellSx={headCellSx}
      />
    </Stack>
  )
}
