import { alpha, createTheme } from '@mui/material/styles'

import {
  bazaarStitchEditorialShadow,
  bazaarStitchMainCtaGradient,
  bazaarStitchNamedColors,
  bazaarStitchShapeBorderRadiusPx,
} from './design-tokens/bazaar-stitch'

const manrope = '"Manrope", "Roboto", "Helvetica", "Arial", sans-serif'
const inter = '"Inter", "Roboto", "Helvetica", "Arial", sans-serif'

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: bazaarStitchNamedColors.primary,
      light: bazaarStitchNamedColors.primary_container,
      dark: bazaarStitchNamedColors.on_primary_fixed_variant,
      contrastText: bazaarStitchNamedColors.on_primary,
    },
    secondary: {
      main: bazaarStitchNamedColors.secondary,
      light: bazaarStitchNamedColors.secondary_fixed_dim,
      dark: bazaarStitchNamedColors.on_secondary_fixed_variant,
      contrastText: bazaarStitchNamedColors.on_secondary,
    },
    background: {
      default: bazaarStitchNamedColors.surface,
      paper: bazaarStitchNamedColors.surface_container_lowest,
    },
    text: {
      primary: bazaarStitchNamedColors.on_surface,
      secondary: bazaarStitchNamedColors.on_surface_variant,
    },
    divider: bazaarStitchNamedColors.outline_variant,
    error: {
      main: bazaarStitchNamedColors.error,
      light: bazaarStitchNamedColors.error_container,
      contrastText: bazaarStitchNamedColors.on_error,
    },
    /** Info sobre `surface` crema: evitar el azul MUI por defecto (contraste pobre). */
    info: {
      main: bazaarStitchNamedColors.secondary,
      light: bazaarStitchNamedColors.secondary_container,
      dark: bazaarStitchNamedColors.on_secondary_fixed,
      contrastText: bazaarStitchNamedColors.on_secondary_fixed,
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
          color: bazaarStitchNamedColors.on_surface,
          borderColor: bazaarStitchNamedColors.outline,
          backgroundColor: alpha(bazaarStitchNamedColors.surface_container_highest, 0.85),
          '& .MuiAlert-icon': {
            color: bazaarStitchNamedColors.secondary,
          },
        },
        standardInfo: {
          color: bazaarStitchNamedColors.on_surface,
          backgroundColor: bazaarStitchNamedColors.surface_container,
          '& .MuiAlert-icon': {
            color: bazaarStitchNamedColors.secondary,
          },
        },
      },
    },
  },
  stitch: {
    namedColors: { ...bazaarStitchNamedColors },
    mainCtaGradient: bazaarStitchMainCtaGradient,
    editorialShadow: bazaarStitchEditorialShadow,
  },
})

export default theme
