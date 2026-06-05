'use client'

import Refresh from '@mui/icons-material/Refresh'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import { useTheme, type Theme } from '@mui/material/styles'

import { filterPillSx, refreshButtonSx } from '@/app/components/table/toolbar-styles'
import { useTranslations } from '@/app/i18n/use-translations'

export type OrderListFilter = 'all' | 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled'

type StitchNamedColors = Theme['stitch']['namedColors']

export type OrdersTableToolbarProps = {
  loaded: boolean
  fetching: boolean
  filter: OrderListFilter
  onFilter: (f: OrderListFilter) => void
  onRefresh: () => void
  nc: StitchNamedColors
}

const FILTER_KEYS = {
  all: 'orders.table.filters.all',
  pending: 'orders.table.filters.pending',
  paid: 'orders.table.filters.paid',
  shipped: 'orders.table.filters.shipped',
  delivered: 'orders.table.filters.delivered',
  cancelled: 'orders.table.filters.cancelled',
} as const satisfies Record<OrderListFilter, `orders.table.filters.${string}`>

export function OrdersTableToolbar({ loaded, fetching, filter, onFilter, onRefresh }: OrdersTableToolbarProps) {
  const { t } = useTranslations()
  const theme = useTheme()

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ xs: 'stretch', sm: 'center' }}
      justifyContent="space-between"
    >
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {(['all', 'pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const).map((key) => (
          <Button
            key={key}
            type="button"
            variant={filter === key ? 'contained' : 'outlined'}
            disabled={!loaded}
            onClick={() => onFilter(key)}
            aria-pressed={filter === key}
            sx={filterPillSx(theme, filter === key)}
          >
            {t(FILTER_KEYS[key])}
          </Button>
        ))}
      </Stack>

      <Button
        type="button"
        variant="contained"
        startIcon={
          !loaded || fetching ? <CircularProgress size={18} color="inherit" aria-hidden /> : <Refresh aria-hidden />
        }
        onClick={onRefresh}
        disabled={!loaded || fetching}
        sx={refreshButtonSx(theme)}
      >
        {t('orders.table.refresh')}
      </Button>
    </Stack>
  )
}
