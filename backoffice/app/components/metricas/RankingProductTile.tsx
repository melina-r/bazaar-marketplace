'use client'

import Link from 'next/link'

import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded'

import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type RankingProductTileProps = {
  rank: number
  name: string
  viewsLabel: string
  imageSrc?: string
  productId?: string
}

export function RankingProductTile({ rank, name, viewsLabel, imageSrc, productId }: RankingProductTileProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const href = productId ? `/productos/${encodeURIComponent(productId)}` : undefined

  const content = (
    <Box sx={{ width: '100%', minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box
        className="ranking-tile-image"
        sx={{
          width: '100%',
          aspectRatio: '1 / 1',
          borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
          bgcolor: alpha(nc.surface_container, 0.8),
          border: `1px solid ${alpha(nc.outline_variant, 0.6)}`,
          overflow: 'hidden',
          boxShadow: theme.stitch.editorialShadow,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          transition: 'box-shadow 160ms ease',
        }}
      >
        {imageSrc ? (
          <Box component="img" src={imageSrc} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <Inventory2Rounded sx={{ fontSize: 36, color: alpha(nc.on_surface_variant, 0.55) }} aria-hidden />
        )}
      </Box>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          mt: 1.25,
          px: 0.25,
          pt: 0.25,
        }}
      >
        <Typography variant="caption" sx={{ color: nc.on_surface_variant, fontWeight: 800, mb: 0.5 }}>
          #{String(rank).padStart(2, '0')}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            flex: 1,
            fontWeight: 900,
            color: nc.on_surface,
            lineHeight: 1.25,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            mb: 0.75,
          }}
        >
          {name}
        </Typography>
        <Typography variant="caption" sx={{ color: nc.primary, fontWeight: 900, mt: 'auto' }}>
          {viewsLabel}
        </Typography>
      </Box>
    </Box>
  )

  if (!href) return content

  return (
    <Box
      component={Link}
      href={href}
      sx={{
        width: '100%',
        minWidth: 0,
        height: '100%',
        display: 'block',
        textDecoration: 'none',
        color: 'inherit',
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        transition: 'transform 160ms ease, box-shadow 160ms ease',
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        '&:hover': {
          transform: 'translateY(-2px)',
          '& .ranking-tile-image': {
            boxShadow: `0px 16px 36px ${alpha(nc.primary, theme.palette.mode === 'dark' ? 0.22 : 0.14)}`,
          },
        },
      }}
    >
      {content}
    </Box>
  )
}
