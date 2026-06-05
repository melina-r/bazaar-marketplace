import { alpha, type Theme } from '@mui/material/styles'

/**
 * Tonos semánticos para chips de estado (productos, órdenes, fulfillments).
 * El estilo resultante es *mode-aware*: conserva el look en el theme claro y
 * garantiza contraste legible del texto en los themes oscuros (slate / indigo).
 */
export type StatusChipTone = 'success' | 'info' | 'warning' | 'error' | 'brand' | 'neutral'

export type StatusChipColors = {
  bgcolor: string
  color: string
  border: string
}

/**
 * Colores legibles para un chip tintado según el tono.
 *
 * En claro el texto usa la variante oscura del color (sobre fondo tenue claro);
 * en oscuro usa una variante clara para que nunca quede texto oscuro sobre
 * fondo oscuro.
 */
export function softStatusChipColors(theme: Theme, tone: StatusChipTone): StatusChipColors {
  const nc = theme.stitch.namedColors
  const dark = theme.palette.mode === 'dark'

  switch (tone) {
    case 'success':
      return {
        bgcolor: alpha(theme.palette.success.main, dark ? 0.2 : 0.1),
        color: dark ? theme.palette.success.light : theme.palette.success.dark,
        border: `1px solid ${alpha(theme.palette.success.main, dark ? 0.42 : 0.28)}`,
      }
    case 'info':
      return {
        bgcolor: alpha(theme.palette.info.main, dark ? 0.24 : 0.12),
        // `info.contrastText` es oscuro en este theme: para fondo tintado usamos
        // texto propio (oscuro en claro / claro en oscuro) para no perder contraste.
        color: dark ? nc.on_surface : theme.palette.info.dark,
        border: `1px solid ${alpha(theme.palette.info.main, dark ? 0.45 : 0.3)}`,
      }
    case 'warning':
      return {
        bgcolor: alpha(nc.secondary_container, 0.55),
        color: dark ? nc.on_surface : nc.on_secondary_container,
        border: `1px solid ${alpha(nc.secondary, dark ? 0.4 : 0.22)}`,
      }
    case 'error':
      return {
        bgcolor: alpha(theme.palette.error.main, dark ? 0.22 : 0.1),
        color: dark ? theme.palette.error.light : theme.palette.error.main,
        border: `1px solid ${alpha(theme.palette.error.main, dark ? 0.42 : 0.3)}`,
      }
    case 'brand':
      return {
        bgcolor: alpha(theme.palette.primary.main, dark ? 0.24 : 0.12),
        color: dark ? theme.palette.primary.main : theme.palette.primary.dark,
        border: `1px solid ${alpha(theme.palette.primary.main, dark ? 0.45 : 0.32)}`,
      }
    case 'neutral':
    default:
      return {
        bgcolor: alpha(nc.surface_container_high, 0.85),
        color: nc.on_surface_variant,
        border: `1px solid ${alpha(nc.outline_variant, dark ? 0.3 : 0.45)}`,
      }
  }
}

/**
 * Colores para avatares tintados con iniciales (vendedores, etc.).
 *
 * Usa el `secondary_container` como fondo, pero en los themes oscuros el token
 * `on_secondary_fixed_variant` es oscuro (heredado del theme claro) y quedaría
 * texto oscuro sobre fondo oscuro. Por eso en oscuro forzamos texto claro.
 */
export function tintedAvatarColors(theme: Theme): { bgcolor: string; color: string } {
  const nc = theme.stitch.namedColors
  const dark = theme.palette.mode === 'dark'
  return {
    bgcolor: alpha(nc.secondary_container, 0.95),
    color: dark ? nc.on_surface : nc.on_secondary_fixed_variant,
  }
}
