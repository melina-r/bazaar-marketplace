'use client'

import CloudOffOutlined from '@mui/icons-material/CloudOffOutlined'
import { useId } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx, bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

const defaultDescription =
  'No pudimos cargar los datos en este momento. Por favor, verificá tu conexión a internet o intentá nuevamente.'

export type ConnectionErrorPanelProps = {
  /** Título principal (p. ej. «Error de conexión»). */
  title?: string
  /** Párrafo explicativo; por defecto copy genérico de red / carga. */
  description?: string
  /** Detalle técnico opcional (ej. mensaje de `fetch` o código HTTP). */
  technicalDetail?: string | null
  onRetry: () => void | Promise<void>
  retryLabel?: string
  /** Destino del enlace secundario (p. ej. ruta de estado del sistema). */
  systemStatusHref?: string
  systemStatusLabel?: string
}

/**
 * Estado vacío de error de carga / red (Stitch Bazaar): tarjeta centrada, ícono, texto y reintento.
 * Reutilizable en tabla de usuarios, dashboards u otras pantallas que fallen al obtener datos.
 */
export function ConnectionErrorPanel({
  title = 'Error de conexión',
  description = defaultDescription,
  technicalDetail,
  onRetry,
  retryLabel = 'Reintentar',
  systemStatusHref = '#',
  systemStatusLabel = 'Ver estado del sistema',
}: ConnectionErrorPanelProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const titleId = useId()

  return (
    <Box
      component="section"
      role="alert"
      aria-labelledby={titleId}
      sx={{
        display: 'flex',
        justifyContent: 'center',
        py: { xs: 4, sm: 6 },
        px: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 420,
          p: { xs: 3, sm: 4 },
          textAlign: 'center',
          borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
          bgcolor: nc.surface_container_lowest,
          border: `1px solid ${nc.outline_variant}`,
          boxShadow: theme.stitch.editorialShadow,
        }}
      >
        <Stack spacing={3} alignItems="center">
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: nc.error_container,
            }}
          >
            <CloudOffOutlined sx={{ fontSize: 36, color: nc.error }} aria-hidden />
          </Box>

          <Stack spacing={1.25} alignItems="center">
            <Typography
              id={titleId}
              component="h2"
              variant="h6"
              sx={{
                fontFamily: theme.typography.subtitle1.fontFamily,
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: 'text.primary',
              }}
            >
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55, maxWidth: 360 }}>
              {description}
            </Typography>
            {technicalDetail ? (
              <Typography
                component="p"
                variant="caption"
                sx={{
                  fontFamily: 'ui-monospace, Menlo, monospace',
                  color: nc.on_surface_variant,
                  opacity: 0.95,
                }}
              >
                {technicalDetail}
              </Typography>
            ) : null}
          </Stack>

          <Button
            type="button"
            variant="contained"
            size="large"
            fullWidth
            onClick={() => void onRetry()}
            sx={{
              maxWidth: 320,
              py: 1.5,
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
            {retryLabel}
          </Button>

          <Link
            href={systemStatusHref}
            underline="hover"
            sx={{
              fontSize: 14,
              fontWeight: 600,
              color: nc.on_surface_variant,
              '&:hover': { color: 'primary.main' },
            }}
          >
            {systemStatusLabel}
          </Link>
        </Stack>
      </Paper>
    </Box>
  )
}
