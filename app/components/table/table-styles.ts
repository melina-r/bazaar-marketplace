import { alpha, type Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

/**
 * Estilos compartidos de las tablas de filas densas (órdenes, usuarios).
 * Centraliza cabecera, contenedor y comportamiento de fila para una estética
 * consistente y profesional ("data-dense" + feedback de hover accesible).
 */

/** Celdas de cabecera: etiqueta uppercase con acento, fondo sutil y borde inferior. */
export function tableHeadCellSx(theme: Theme): SxProps<Theme> {
  const nc = theme.stitch.namedColors
  return {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: 'primary.main',
    bgcolor: nc.surface_container,
    borderBottom: `1px solid ${nc.outline_variant}`,
    py: 1.75,
    fontFamily: theme.typography.button.fontFamily,
  }
}

/** Contenedor `Paper` de la tabla: radio, sombra editorial, borde y recorte.
 * `overflow: auto` mantiene el recorte de esquinas y habilita scroll horizontal en mobile. */
export function tablePaperSx(theme: Theme): SxProps<Theme> {
  const nc = theme.stitch.namedColors
  return {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    boxShadow: theme.stitch.editorialShadow,
    bgcolor: nc.surface_container_lowest,
    border: `1px solid ${nc.outline_variant}`,
    overflow: 'auto',
  }
}

/** Contenedor del pie de paginación en la vista mobile (tarjetas): borde + radio + recorte. */
export function mobileFooterWrapperSx(theme: Theme): SxProps<Theme> {
  const nc = theme.stitch.namedColors
  return {
    mt: 1.5,
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    border: `1px solid ${nc.outline_variant}`,
    bgcolor: nc.surface_container_lowest,
    overflow: 'hidden',
    '& > *': { borderTop: 0 },
  }
}

/**
 * Fila del cuerpo: densidad consistente + hover con tinte de acento y un indicador
 * lateral (box-shadow inset, sin layout-shift). Respeta `prefers-reduced-motion`.
 */
export function tableBodyRowSx(theme: Theme): SxProps<Theme> {
  const nc = theme.stitch.namedColors
  const isDark = theme.palette.mode === 'dark'
  return {
    transition: 'background-color 160ms ease-out',
    '& td': { borderColor: nc.outline_variant, py: 1.75 },
    '&:last-of-type td': { borderBottom: 0 },
    '&.MuiTableRow-hover:hover': {
      backgroundColor: alpha(theme.palette.primary.main, isDark ? 0.1 : 0.05),
    },
    '&.MuiTableRow-hover:hover td:first-of-type': {
      boxShadow: `inset 3px 0 0 ${theme.palette.primary.main}`,
    },
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  }
}
