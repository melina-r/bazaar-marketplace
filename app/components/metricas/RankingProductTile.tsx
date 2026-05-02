'use client'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type RankingProductTileProps = {
  rank: number
  name: string
  viewsLabel: string
  imageSrc?: string
}

export function RankingProductTile({ rank, name, viewsLabel, imageSrc }: RankingProductTileProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Box sx={{ width: 180, flexShrink: 0 }}>
      <Box
        sx={{
          width: '100%',
          aspectRatio: '1 / 1',
          borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
          bgcolor: alpha(nc.surface_container, 0.8),
          border: `1px solid ${alpha(nc.outline_variant, 0.6)}`,
          overflow: 'hidden',
          boxShadow: theme.stitch.editorialShadow,
        }}
      >
        {imageSrc ? (
          <Box component="img" src={imageSrc} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : null}
      </Box>

      <Stack spacing={0.5} sx={{ mt: 1.25, px: 0.25 }}>
        <Typography variant="caption" sx={{ color: nc.on_surface_variant, fontWeight: 800 }}>
          #{String(rank).padStart(2, '0')}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 900,
            color: nc.on_surface,
            lineHeight: 1.25,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {name}
        </Typography>
        <Typography variant="caption" sx={{ color: nc.primary, fontWeight: 900 }}>
          {viewsLabel}
        </Typography>
      </Stack>
    </Box>
  )
}

