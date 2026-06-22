'use client'

import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import { MetricsCardShell } from './MetricsCardShell'
import { RankingProductTile, type RankingProductTileProps } from './RankingProductTile'

import { useTranslations } from '@/app/i18n/use-translations'

export type ProductsRankingCardProps = {
  items: RankingProductTileProps[]
  title?: string
  subtitle?: string
  footnote?: string | null
}

export function ProductsRankingCard({ items, title, subtitle, footnote }: ProductsRankingCardProps) {
  const { t } = useTranslations()
  const nc = useTheme().stitch.namedColors

  const resolvedTitle = title ?? t('metrics.productsRanking.title')
  const resolvedSubtitle = subtitle ?? t('metrics.productsRanking.subtitle')
  const resolvedFootnote = footnote === undefined ? t('metrics.productsRanking.footnoteMock') : footnote

  return (
    <MetricsCardShell title={resolvedTitle} subtitle={resolvedSubtitle}>
      <Box
        sx={{
          display: { xs: 'flex', md: 'grid' },
          gridTemplateColumns: { md: 'repeat(5, minmax(0, 1fr))' },
          alignItems: 'stretch',
          gap: { xs: 2, md: 3 },
          width: '100%',
          overflowX: { xs: 'auto', md: 'visible' },
          pb: { xs: 0.5, md: 0 },
          scrollSnapType: { xs: 'x mandatory', md: 'none' },
          WebkitOverflowScrolling: 'touch',
          '& > *': {
            flex: { xs: '0 0 148px', md: 'initial' },
            scrollSnapAlign: { xs: 'start', md: 'unset' },
          },
        }}
      >
        {items.map((it) => (
          <RankingProductTile key={`${it.rank}-${it.productId ?? it.name}`} {...it} />
        ))}
      </Box>
      {resolvedFootnote ? (
        <Typography variant="caption" sx={{ color: nc.on_surface_variant, fontWeight: 600, mt: 2, display: 'block' }}>
          {resolvedFootnote}
        </Typography>
      ) : null}
    </MetricsCardShell>
  )
}
