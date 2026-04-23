import { alpha, createTheme } from '@mui/material/styles'

import {
  bazaarStitchEditorialShadow,
  bazaarStitchMainCtaGradient,
  bazaarStitchNamedColors,
  bazaarStitchShapeBorderRadiusPx,
} from './design-tokens/bazaar-stitch'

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
    typography: {
      fontFamily: inter,
      h1: { fontFamily: manrope, fontWeight: 800 },
      h2: { fontFamily: manrope, fontWeight: 700 },
      h3: { fontFamily: manrope, fontWeight: 700 },
      h4: { fontFamily: manrope, fontWeight: 700 },
      h5: { fontFamily: manrope, fontWeight: 700 },
      h6: { fontFamily: manrope, fontWeight: 700 },
      subtitle1: { fontFamily: manrope, fontWeight: 600 },
      subtitle2: { fontFamily: manrope, fontWeight: 600 },
      button: { fontFamily: manrope, fontWeight: 700, letterSpacing: '0.02em' },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: bazaarStitchShapeBorderRadiusPx,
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
