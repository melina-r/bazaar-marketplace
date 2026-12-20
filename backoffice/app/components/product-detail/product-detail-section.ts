import type { Theme } from '@mui/material/styles'
import { alpha } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

/** Estilo de tarjeta de sección (detalle de producto). */
export function productDetailSectionSx(theme: Theme) {
  const nc = theme.stitch.namedColors
  return {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    border: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
    bgcolor: nc.surface_container_lowest,
    boxShadow: theme.stitch.editorialShadow,
    p: { xs: 2, sm: 2.5 },
  }
}

export function productDetailSectionTitleSx(theme: Theme) {
  return {
    fontWeight: 900,
    letterSpacing: '-0.02em',
    color: theme.palette.text.primary,
  }
}

export function productDetailSubsectionLabelSx(theme: Theme) {
  return {
    display: 'block',
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase' as const,
    color: theme.palette.text.secondary,
  }
}

export function productDetailEyebrowSx(theme: Theme) {
  return {
    display: 'block',
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.2em',
    color: theme.palette.primary.main,
  }
}
