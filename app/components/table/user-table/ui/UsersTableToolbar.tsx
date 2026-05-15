'use client'

import Clear from '@mui/icons-material/Clear'
import Search from '@mui/icons-material/Search'

import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { alpha, type Theme } from '@mui/material/styles'

import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

type StitchNamedColors = Theme['stitch']['namedColors']

export type UsersTableToolbarProps = {
  loaded: boolean
  fetching: boolean
  onRefresh: () => void
  nc: StitchNamedColors
  /** Texto del buscador (nombre o email); se sincroniza con el padre. */
  searchValue: string
  onSearchChange: (value: string) => void
}

export function UsersTableToolbar({
  loaded,
  fetching,
  onRefresh,
  nc,
  searchValue,
  onSearchChange,
}: UsersTableToolbarProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ xs: 'stretch', sm: 'center' }}
      justifyContent="space-between"
    >
      <TextField
        type="text"
        inputMode="search"
        value={searchValue}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Buscar por nombre o email…"
        inputProps={{ 'aria-label': 'Buscar usuarios por nombre o email', role: 'searchbox' }}
        size="small"
        sx={{
          flex: 1,
          maxWidth: { sm: 420 },
          '& .MuiOutlinedInput-root': {
            borderRadius: `${bazaarStitchShapeBorderRadiusPx}px`,
            bgcolor: nc.surface_container_lowest,
          },
        }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search sx={{ color: nc.on_surface_variant }} fontSize="small" aria-hidden />
              </InputAdornment>
            ),
            endAdornment: searchValue ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label="Limpiar búsqueda"
                  onClick={() => onSearchChange('')}
                  edge="end"
                >
                  <Clear fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          },
        }}
      />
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
