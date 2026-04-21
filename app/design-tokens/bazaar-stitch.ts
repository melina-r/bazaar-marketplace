/**
 * Paleta y tokens del proyecto **Bazaar - BO** en Google Stitch
 * (`designTheme.namedColors` + assets de la pantalla «Login - Bazaar Admin»).
 * Fuente: export HTML / MCP `list_projects` + `get_screen`.
 */
export const bazaarStitchNamedColors = {
  background: '#fdf9ee',
  error: '#ba1a1a',
  error_container: '#ffdad6',
  inverse_on_surface: '#f4f1e6',
  inverse_primary: '#ffb4a4',
  inverse_surface: '#31312a',
  on_background: '#1c1c15',
  on_error: '#ffffff',
  on_error_container: '#93000a',
  on_primary: '#ffffff',
  on_primary_container: '#752311',
  on_primary_fixed: '#3d0600',
  on_primary_fixed_variant: '#7f2a18',
  on_secondary: '#ffffff',
  on_secondary_container: '#725e73',
  on_secondary_fixed: '#251628',
  on_secondary_fixed_variant: '#534155',
  on_surface: '#1c1c15',
  on_surface_variant: '#56423e',
  on_tertiary: '#ffffff',
  on_tertiary_container: '#444024',
  on_tertiary_fixed: '#1f1c04',
  on_tertiary_fixed_variant: '#4b472b',
  outline: '#89726d',
  outline_variant: '#dcc0ba',
  primary: '#9e412c',
  primary_container: '#ff8b71',
  primary_fixed: '#ffdad3',
  primary_fixed_dim: '#ffb4a4',
  secondary: '#6c586d',
  secondary_container: '#f5daf4',
  secondary_fixed: '#f5daf4',
  secondary_fixed_dim: '#d8bfd8',
  surface: '#fdf9ee',
  surface_bright: '#fdf9ee',
  surface_container: '#f1eee3',
  surface_container_high: '#ece8dd',
  surface_container_highest: '#e6e2d8',
  surface_container_low: '#f7f3e8',
  surface_container_lowest: '#ffffff',
  surface_dim: '#dddacf',
  surface_tint: '#9e412c',
  surface_variant: '#e6e2d8',
  tertiary: '#635f40',
  tertiary_container: '#b2ac88',
  tertiary_fixed: '#eae3bc',
  tertiary_fixed_dim: '#cec7a2',
} as const satisfies Record<string, string>

/** Radios Stitch: `ROUND_EIGHT` (CTA / campos); contenedor login `rounded-xl` (12px). */
export const bazaarStitchShapeBorderRadiusPx = 8

export const bazaarStitchCardBorderRadiusPx = 12

/** Degradado CTA principal (design system Stitch). */
export const bazaarStitchMainCtaGradient =
  'linear-gradient(45deg, #9e412c, #ff8b71)'

/** Sombra editorial (tinte primary, baja opacidad). */
export const bazaarStitchEditorialShadow =
  '0px 12px 32px rgba(158, 65, 44, 0.08)'

export const bazaarStitchLoginHeroImageSrc =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCvlJZf5ni-dVArUCg9AVPWfNWczKc0T9zzIc_co0oDTWTV6McenuVybOpy-1z-m5-nj9DT3cvizJvbVDOurxqcUqjJz87on-zR4GwxwmCpXteg7cruIbo1ZR2n4O7bRIHa2VVBCpMlsgFi8keJd98mqllbXjZeBuwK4GByaI7YxBoIzd2Tlqqo-9MIPHXWls0okQtOKO4Gv-zM7gOO_S6BVA-eEJ7vxslQEiE7RDRIk5WuHy6MW9cowbNsfM0Obo6IqHQb2I77WQo'

export const bazaarStitchLoginGoogleIconSrc =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuChVrK0fO6OgxOyLSOe17Vn7kMzcOeset_KNd-HGFHikUf8EVLzDL6LkGd1gzgET_bf_mYhbJiAOIsiCQbVD5gorD84DhIYf8L9T3LWqAIrwU06rNf3IPKFt_yr29xGSSo6mPuDRHYCHUxlyfIA-4FZRgstm9pWHX0B5dNctDPHLHQMYSx67bOY850Z1gNHglkcP8sDAJ7Xl2hwOs4zCyRx8GaNjqiW3l3YPIRRQfIaBb82qK6Ln_PuTZVK8G-zFklKVrNJLw7yCfQ'
