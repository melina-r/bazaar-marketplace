'use client'

import Refresh from '@mui/icons-material/Refresh'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import { alpha, type Theme } from '@mui/material/styles'

import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type UserListFilter = 'all' | 'active' | 'blocked'

const FILTER_LABELS = { all: 'Todos', active: 'Activos', blocked: 'Bloqueados' } as const satisfies Record<
  UserListFilter,
  string
>

type StitchNamedColors = Theme['stitch']['namedColors']

export type UsersTableToolbarProps = {
  loaded: boolean
  fetching: boolean
  filter: UserListFilter
  onFilter: (f: UserListFilter) => void
  onRefresh: () => void
  nc: StitchNamedColors
}

export function UsersTableToolbar({ loaded, fetching, filter, onFilter, onRefresh, nc }: UsersTableToolbarProps) {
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
          bgcolor: nc.inverse_surface,
          color: nc.inverse_on_surface,
          '&:hover': { bgcolor: nc.inverse_surface },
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
        {(['all', 'active', 'blocked'] as const).map((key) => (
          <Button
            key={key}
            type="button"
            variant={filter === key ? 'contained' : 'outlined'}
            disabled={!loaded}
            onClick={() => onFilter(key)}
            aria-pressed={filter === key}
            sx={filterButtonSx(filter === key)}
          >
            {FILTER_LABELS[key]}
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
          '&:focus-visible': {
            outline: `2px solid ${nc.on_surface}`,
            outlineOffset: 2,
          },
        }}
      >
        Actualizar
      </Button>
    </Stack>
  )
}

