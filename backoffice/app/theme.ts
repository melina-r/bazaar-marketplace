import { alpha, createTheme, type Shadows } from '@mui/material/styles'

import {
  bazaarStitchCardBorderRadiusPx,
  bazaarStitchEditorialShadow,
  bazaarStitchMainCtaGradient,
  bazaarStitchNamedColors,
  bazaarStitchShapeBorderRadiusPx,
} from './design-tokens/bazaar-stitch'

/**
 * Rampa de sombras multicapa ("Soft UI Evolution"): dos capas de baja opacidad por nivel,
 * con tinte cálido neutro en claro y negro en oscuro. Da profundidad sutil y consistente a
 * todo `Paper`/`Card`/`Menu`/`Dialog`/`AppBar` que use elevación de MUI.
 */
function buildSoftShadows(mode: 'light' | 'dark'): Shadows {
  const tint = mode === 'dark' ? '0, 0, 0' : '28, 28, 21'
  const k = mode === 'dark' ? 2.4 : 1
  const shadows: string[] = ['none']
  for (let i = 1; i <= 24; i += 1) {
    const y1 = Math.round(i * 0.7) + 1
    const b1 = Math.round(i * 1.4) + 2
    const y2 = Math.round(i * 1.8) + 2
    const b2 = Math.round(i * 3.4) + 4
    const a1 = Math.min(0.4, (0.035 + i * 0.0035) * k)
    const a2 = Math.min(0.5, (0.045 + i * 0.0045) * k)
    shadows.push(
      `0px ${y1}px ${b1}px rgba(${tint}, ${a1.toFixed(3)}), 0px ${y2}px ${b2}px rgba(${tint}, ${a2.toFixed(3)})`,
    )
  }
  return shadows as unknown as Shadows
}

const manrope = '"Manrope", "Roboto", "Helvetica", "Arial", sans-serif'
const inter = '"Inter", "Roboto", "Helvetica", "Arial", sans-serif'

export type AppThemeId = 'cozy-light' | 'slate-dark' | 'midnight-indigo'

export const APP_THEME_IDS: readonly AppThemeId[] = ['cozy-light', 'slate-dark', 'midnight-indigo'] as const

type NamedColors = { [K in keyof typeof bazaarStitchNamedColors]: string }

const slateDarkNamedColors: NamedColors = {
  ...bazaarStitchNamedColors,
  background: '#1A1A17',
  surface: '#1A1A17',
  surface_bright: '#1A1A17',
  surface_dim: '#141412',
  surface_container_lowest: '#252522',
  surface_container_low: '#22221f',
  surface_container: '#252522',
  surface_container_high: '#2b2b27',
  surface_container_highest: '#30302b',
  on_background: '#E4E4E1',
  on_surface: '#E4E4E1',
  on_surface_variant: alpha('#E4E4E1', 0.72),
  outline_variant: alpha('#E4E4E1', 0.18),
  outline: alpha('#E4E4E1', 0.26),
  primary: '#FF8B71',
  primary_container: alpha('#FF8B71', 0.28),
  on_primary: '#1A1A17',
  secondary: '#4A5D5A',
  secondary_container: alpha('#4A5D5A', 0.28),
  on_secondary: '#E4E4E1',
  // Acento terciario aclarado para mantener contraste como texto/ícono sobre superficie oscura.
  tertiary: '#D9C79B',
  tertiary_container: alpha('#D9C79B', 0.24),
}

const midnightIndigoNamedColors: NamedColors = {
  ...bazaarStitchNamedColors,
  background: '#111827',
  surface: '#111827',
  surface_bright: '#111827',
  surface_dim: '#0b1020',
  surface_container_lowest: '#1E293B',
  surface_container_low: '#182235',
  surface_container: '#1E293B',
  surface_container_high: '#22314a',
  surface_container_highest: '#263857',
  on_background: '#F1F5F9',
  on_surface: '#F1F5F9',
  on_surface_variant: alpha('#F1F5F9', 0.74),
  outline_variant: alpha('#F1F5F9', 0.18),
  outline: alpha('#F1F5F9', 0.26),
  primary: '#A78BFA',
  primary_container: alpha('#A78BFA', 0.26),
  on_primary: '#111827',
  secondary: '#2DD4BF',
  secondary_container: alpha('#2DD4BF', 0.24),
  on_secondary: '#111827',
  // Acento terciario (ámbar claro) legible sobre el índigo profundo.
  tertiary: '#FBBF24',
  tertiary_container: alpha('#FBBF24', 0.22),
}

function namedColorsFor(themeId: AppThemeId): NamedColors {
  if (themeId === 'slate-dark') return slateDarkNamedColors
  if (themeId === 'midnight-indigo') return midnightIndigoNamedColors
  return bazaarStitchNamedColors
}

function mainCtaGradientFor(themeId: AppThemeId): string {
  if (themeId === 'midnight-indigo') return 'linear-gradient(45deg, #A78BFA, #2DD4BF)'
  if (themeId === 'slate-dark') return 'linear-gradient(45deg, #FF8B71, #9e412c)'
  return bazaarStitchMainCtaGradient
}

export function createAppTheme(themeId: AppThemeId) {
  const nc = namedColorsFor(themeId)
  const mode = themeId === 'cozy-light' ? 'light' : 'dark'

  return createTheme({
    palette: {
      mode,
      primary: {
        main: nc.primary,
        light: nc.primary_container,
        dark: nc.on_primary_fixed_variant,
        contrastText: nc.on_primary,
      },
      secondary: {
        main: nc.secondary,
        light: nc.secondary_container,
        dark: nc.on_secondary_fixed_variant,
        contrastText: nc.on_secondary,
      },
      background: {
        default: nc.surface,
        paper: nc.surface_container_lowest,
      },
      text: {
        primary: nc.on_surface,
        secondary: nc.on_surface_variant,
      },
      divider: nc.outline_variant,
      error: {
        main: nc.error,
        light: nc.error_container,
        contrastText: nc.on_error,
      },
      info: {
        main: nc.secondary,
        light: nc.secondary_container,
        dark: nc.on_secondary_fixed,
        contrastText: nc.on_secondary_fixed,
      },
    },
    shape: {
      borderRadius: bazaarStitchShapeBorderRadiusPx,
    },
    shadows: buildSoftShadows(mode),
    typography: {
      fontFamily: inter,
      h1: { fontFamily: manrope, fontWeight: 800, fontSize: '2.5rem', lineHeight: 1.1, letterSpacing: '-0.03em' },
      h2: { fontFamily: manrope, fontWeight: 800, fontSize: '2rem', lineHeight: 1.15, letterSpacing: '-0.025em' },
      h3: { fontFamily: manrope, fontWeight: 800, fontSize: '1.875rem', lineHeight: 1.2, letterSpacing: '-0.02em' },
      h4: { fontFamily: manrope, fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.25, letterSpacing: '-0.02em' },
      h5: { fontFamily: manrope, fontWeight: 700, fontSize: '1.25rem', lineHeight: 1.3, letterSpacing: '-0.015em' },
      h6: { fontFamily: manrope, fontWeight: 700, fontSize: '1.0625rem', lineHeight: 1.4, letterSpacing: '-0.01em' },
      subtitle1: { fontFamily: manrope, fontWeight: 600, lineHeight: 1.45 },
      subtitle2: { fontFamily: manrope, fontWeight: 600, lineHeight: 1.4 },
      body1: { lineHeight: 1.6 },
      body2: { lineHeight: 1.55 },
      button: { fontFamily: manrope, fontWeight: 700, letterSpacing: '0.02em' },
      overline: { fontFamily: manrope, fontWeight: 800, fontSize: '0.6875rem', letterSpacing: '0.12em' },
      caption: { lineHeight: 1.4 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          // Scrollbars finas y al tono (WebKit).
          '*::-webkit-scrollbar': { width: 10, height: 10 },
          '*::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
          '*::-webkit-scrollbar-thumb': {
            backgroundColor: alpha(nc.outline, 0.4),
            borderRadius: 8,
            border: '2px solid transparent',
            backgroundClip: 'padding-box',
          },
          '*::-webkit-scrollbar-thumb:hover': { backgroundColor: alpha(nc.outline, 0.6) },
          // Firefox.
          '*': { scrollbarWidth: 'thin', scrollbarColor: `${alpha(nc.outline, 0.4)} transparent` },
          // Color de selección de texto al tono de marca.
          '::selection': { backgroundColor: alpha(nc.primary, 0.24), color: nc.on_surface },
          // Tooltips de @mui/x-charts al theme (no caja blanca por defecto).
          '.MuiChartsTooltip-paper': {
            backgroundColor: nc.surface_container_lowest,
            border: `1px solid ${nc.outline_variant}`,
            borderRadius: 10,
            boxShadow: bazaarStitchEditorialShadow,
            color: nc.on_surface,
            overflow: 'hidden',
          },
          '.MuiChartsTooltip-table': { fontFamily: inter },
          '.MuiChartsTooltip-labelCell, .MuiChartsTooltip-valueCell': { color: nc.on_surface },
          '.MuiChartsTooltip-mark': { borderRadius: 4 },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: bazaarStitchShapeBorderRadiusPx,
            transition: 'background-color 200ms ease-out, box-shadow 200ms ease-out, border-color 200ms ease-out',
            '&.Mui-focusVisible': {
              outline: `2px solid ${alpha(nc.primary, 0.6)}`,
              outlineOffset: 2,
            },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            '&.Mui-focusVisible': {
              outline: `2px solid ${alpha(nc.primary, 0.6)}`,
              outlineOffset: 2,
            },
          },
        },
      },
      MuiFilledInput: {
        styleOverrides: {
          root: {
            borderRadius: `${bazaarStitchShapeBorderRadiusPx}px ${bazaarStitchShapeBorderRadiusPx}px 0 0`,
          },
        },
      },
      // Diálogos unificados: paper redondeado con borde sutil y backdrop con desenfoque.
      MuiDialog: {
        defaultProps: {
          slotProps: {
            backdrop: { sx: { backdropFilter: 'blur(2px)' } },
          },
        },
        styleOverrides: {
          paper: {
            borderRadius: bazaarStitchCardBorderRadiusPx * 1.5,
            border: `1px solid ${alpha(nc.outline_variant, mode === 'dark' ? 0.3 : 0.6)}`,
            backgroundImage: 'none',
          },
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontWeight: 800,
            letterSpacing: '-0.02em',
            paddingBottom: 8,
          },
        },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: {
            padding: '8px 24px 20px',
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          outlinedInfo: {
            color: nc.on_surface,
            borderColor: nc.outline,
            backgroundColor: alpha(nc.surface_container_highest, 0.85),
            '& .MuiAlert-icon': {
              color: nc.secondary,
            },
          },
          standardInfo: {
            color: nc.on_surface,
            backgroundColor: nc.surface_container,
            '& .MuiAlert-icon': {
              color: nc.secondary,
            },
          },
        },
      },
    },
    stitch: {
      namedColors: { ...nc },
      mainCtaGradient: mainCtaGradientFor(themeId),
      editorialShadow: bazaarStitchEditorialShadow,
    },
  })
}

const theme = createAppTheme('cozy-light')

export default theme
