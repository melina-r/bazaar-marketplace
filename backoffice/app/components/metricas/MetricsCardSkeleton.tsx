'use client'

import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type MetricsCardSkeletonProps = {
  /** Etiqueta accesible para el estado de carga. */
  ariaLabel?: string
}

/**
 * Placeholder de carga con la misma silueta que `MetricsCardShell`:
 * cabecera (título + chip), área de gráfico y pie. Evita el salto de layout
 * y el spinner suelto que rompía con el diseño de las cards.
 */
export function MetricsCardSkeleton({ ariaLabel }: MetricsCardSkeletonProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Card
      aria-busy="true"
      aria-label={ariaLabel}
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx * 1.5}px`,
        border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.22 : 0.55)}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow:
          theme.palette.mode === 'dark'
            ? `0px 12px 32px ${alpha(nc.inverse_surface, 0.18)}`
            : theme.stitch.editorialShadow,
        overflow: 'hidden',
      }}
    >
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack direction="row" spacing={2} alignItems="flex-start" justifyContent="space-between" sx={{ mb: 2 }}>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Skeleton variant="text" width="55%" height={26} animation="wave" />
            <Skeleton variant="text" width="38%" height={18} animation="wave" />
          </Box>
          <Skeleton variant="rounded" width={92} height={24} animation="wave" sx={{ borderRadius: 999, flexShrink: 0 }} />
        </Stack>

        <Box
          sx={{
            height: 200,
            borderRadius: 4,
            bgcolor: alpha(nc.surface_container_low, theme.palette.mode === 'dark' ? 0.55 : 0.65),
            border: `1px solid ${alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.18 : 0.5)}`,
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'flex-end',
            gap: 1.25,
          }}
        >
          {[0.55, 0.78, 0.42, 0.9, 0.62, 0.72, 0.5].map((h, i) => (
            <Skeleton
              key={i}
              variant="rounded"
              animation="wave"
              sx={{ flex: 1, height: `${Math.round(h * 100)}%`, borderRadius: 2 }}
            />
          ))}
        </Box>
      </CardContent>
    </Card>
  )
}
