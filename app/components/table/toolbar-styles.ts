import { alpha, type Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

/**
 * Estilos compartidos de las toolbars de directorio (filtros + actualizar).
 * Unifica el look de los chips de filtro y del botón de refresco entre
 * productos, órdenes y usuarios.
 */

/** Chip/pill de filtro (estado activo = primary sólido; inactivo = superficie con borde). */
export function filterPillSx(theme: Theme, active: boolean): SxProps<Theme> {
  const nc = theme.stitch.namedColors
  return {
    px: 2.75,
    py: 1,
    minWidth: 0,
    borderRadius: 999,
    fontWeight: 800,
    fontSize: 13,
    textTransform: 'none',
    letterSpacing: '-0.01em',
    boxShadow: 'none',
    transition: 'background-color 160ms ease-out, color 160ms ease-out, border-color 160ms ease-out',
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
          '&:hover': { bgcolor: alpha(nc.surface_container_high, 0.9), borderColor: alpha(nc.outline, 0.5) },
        }),
  }
}

/** Botón de acción principal de la toolbar (Actualizar): primary con sombra de color y foco visible. */
export function refreshButtonSx(theme: Theme): SxProps<Theme> {
  const nc = theme.stitch.namedColors
  return {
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
  }
}
