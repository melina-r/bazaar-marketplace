'use client'

import ArrowForward from '@mui/icons-material/ArrowForward'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { MetricsCardShell } from './MetricsCardShell'
import { RankingProductTile, type RankingProductTileProps } from './RankingProductTile'

export type ProductsRankingCardProps = {
  items: RankingProductTileProps[]
  title?: string
  subtitle?: string
  onViewFullReportClick?: () => void
}

export function ProductsRankingCard({
  items,
  title = 'Ranking de Productos Más Vendidos',
  subtitle = 'Top 5 Curaduría Bazaar',
  onViewFullReportClick,
}: ProductsRankingCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <MetricsCardShell
      title={title}
      subtitle={subtitle}
      action={
        <Link
          component="button"
          type="button"
          underline="none"
          onClick={() => onViewFullReportClick?.()}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            color: nc.primary,
            fontWeight: 900,
            fontSize: 13,
            px: 1,
            py: 0.75,
            borderRadius: 999,
            '&:hover': { bgcolor: alpha(nc.primary, 0.08) },
          }}
          aria-label="Ver reporte completo"
        >
          Ver reporte completo <ArrowForward fontSize="small" aria-hidden />
        </Link>
      }
    >
      <Stack direction="row" spacing={2} sx={{ overflowX: 'auto', pb: 0.5 }}>
        {items.map((it) => (
          <RankingProductTile key={`${it.rank}-${it.name}`} {...it} />
        ))}
      </Stack>
      <Typography variant="caption" sx={{ color: nc.on_surface_variant, fontWeight: 600, mt: 2, display: 'block' }}>
        *Mock visual. La lista final saldrá del endpoint de métricas.
      </Typography>
    </MetricsCardShell>
  )
}

