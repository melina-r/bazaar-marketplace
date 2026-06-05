'use client'

import type { ReactNode } from 'react'

import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type EmptyStateProps = {
  /** Ícono (SVG MUI). Se muestra en un badge con el color de acento. */
  icon?: ReactNode
  title: string
  description?: string
  /** Acción opcional (p. ej. botón "Limpiar filtros"). */
  action?: ReactNode
  /** Color del badge del ícono. */
  accent?: 'primary' | 'secondary'
}

/**
 * Estado vacío con personalidad: tarjeta centrada con badge de ícono, título,
 * descripción y acción opcional. Hermano visual de `ConnectionErrorPanel` pero en
 * tono neutro/informativo (no de error).
 */
export function EmptyState({ icon, title, description, action, accent = 'secondary' }: EmptyStateProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const isDark = theme.palette.mode === 'dark'
  const accentHex = accent === 'primary' ? nc.primary : nc.tertiary

  return (
    <Box
      component="section"
      role="status"
      sx={{ display: 'flex', justifyContent: 'center', py: { xs: 3, sm: 5 }, px: 2 }}
    >
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 440,
          p: { xs: 3, sm: 4 },
          textAlign: 'center',
          borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
          bgcolor: nc.surface_container_lowest,
          border: `1px dashed ${alpha(nc.outline, 0.5)}`,
          boxShadow: theme.stitch.editorialShadow,
        }}
      >
        <Stack spacing={2.5} alignItems="center">
          {icon ? (
            <Box
              aria-hidden
              sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: accentHex,
                bgcolor: alpha(accentHex, isDark ? 0.22 : 0.14),
                border: `1px solid ${alpha(accentHex, isDark ? 0.4 : 0.24)}`,
                '& svg': { fontSize: 32 },
              }}
            >
              {icon}
            </Box>
          ) : null}

          <Stack spacing={1} alignItems="center">
            <Typography
              component="h2"
              variant="h6"
              sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: 'text.primary' }}
            >
              {title}
            </Typography>
            {description ? (
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55, maxWidth: 360 }}>
                {description}
              </Typography>
            ) : null}
          </Stack>

          {action ? <Box sx={{ pt: 0.5 }}>{action}</Box> : null}
        </Stack>
      </Paper>
    </Box>
  )
}
