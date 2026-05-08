'use client'

import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { alpha, type Theme } from '@mui/material/styles'

import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

type StitchNamedColors = Theme['stitch']['namedColors']

export type UsersTableToolbarProps = {
  loaded: boolean
  fetching: boolean
  onRefresh: () => void
  nc: StitchNamedColors
}

export function UsersTableToolbar({ loaded, fetching, onRefresh, nc }: UsersTableToolbarProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ xs: 'stretch', sm: 'center' }}
      justifyContent="space-between"
    >
      <span />
      <Button
        type="button"
        variant="contained"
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

