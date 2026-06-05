'use client'

import Refresh from '@mui/icons-material/Refresh'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import { useTheme, type Theme } from '@mui/material/styles'

import { filterPillSx, refreshButtonSx } from '@/app/components/table/toolbar-styles'
import { useTranslations } from '@/app/i18n/use-translations'

export type ProductListFilter = 'all' | 'active' | 'disabled' | 'out_of_stock'

type StitchNamedColors = Theme['stitch']['namedColors']

export type ProductsTableToolbarProps = {
  loaded: boolean
  fetching: boolean
  filter: ProductListFilter
  onFilter: (f: ProductListFilter) => void
  onRefresh: () => void
  nc: StitchNamedColors
}

const FILTER_KEYS = {
  all: 'products.table.filters.all',
  active: 'products.table.filters.active',
  disabled: 'products.table.filters.disabled',
  out_of_stock: 'products.table.filters.outOfStock',
} as const satisfies Record<ProductListFilter, `products.table.filters.${string}`>

export function ProductsTableToolbar({ loaded, fetching, filter, onFilter, onRefresh }: ProductsTableToolbarProps) {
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
        {(['all', 'active', 'disabled', 'out_of_stock'] as const).map((key) => (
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
        {t('products.table.refresh')}
      </Button>
    </Stack>
  )
}
