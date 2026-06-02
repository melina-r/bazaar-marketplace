'use client'

import Refresh from '@mui/icons-material/Refresh'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import { alpha, type Theme } from '@mui/material/styles'

import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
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

export function ProductsTableToolbar({ loaded, fetching, filter, onFilter, onRefresh, nc }: ProductsTableToolbarProps) {
  const { t } = useTranslations()

  const filterButtonSx = (active: boolean) => ({
    px: 2.75,
    py: 1,
    minWidth: 0,
    borderRadius: 999,
    fontWeight: 800,
    fontSize: 13,
    textTransform: 'none' as const,
    letterSpacing: '-0.01em',
    boxShadow: 'none',
    ...(active
      ? {
          bgcolor: 'primary.main',
          color: nc.on_primary,
          '&:hover': { bgcolor: 'primary.dark' },
        }
      : {
          bgcolor: nc.surface_container,
          color: nc.on_surface,
          border: `1px solid ${nc.outline_variant}`,
          '&:hover': { bgcolor: alpha(nc.surface_container_high, 0.9) },
        }),
  })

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
            sx={filterButtonSx(filter === key)}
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
        sx={{
          alignSelf: { xs: 'stretch', sm: 'center' },
          py: 1.25,
          px: 2.5,
          fontWeight: 800,
          textTransform: 'none',
          borderRadius: `${bazaarStitchShapeBorderRadiusPx}px`,
          color: nc.on_primary,
          bgcolor: 'primary.main',
          backgroundImage: 'none',
          boxShadow: `0 8px 20px -6px ${alpha(nc.primary, 0.35)}`,
          '&:hover': {
            bgcolor: 'primary.dark',
            backgroundImage: 'none',
            boxShadow: `0 8px 24px -6px ${alpha(nc.primary, 0.45)}`,
          },
        }}
      >
        {t('products.table.refresh')}
      </Button>
    </Stack>
  )
}
