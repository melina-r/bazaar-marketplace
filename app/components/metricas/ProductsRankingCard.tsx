'use client'

import ArrowForward from '@mui/icons-material/ArrowForward'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { MetricsCardShell } from './MetricsCardShell'
import { RankingProductTile, type RankingProductTileProps } from './RankingProductTile'

import { useTranslations } from '@/app/i18n/use-translations'

export type ProductsRankingCardProps = {
  items: RankingProductTileProps[]
  title?: string
  subtitle?: string
  onViewFullReportClick?: () => void
}

export function ProductsRankingCard({
  items,
  title,
  subtitle,
  onViewFullReportClick,
}: ProductsRankingCardProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors

  const resolvedTitle = title ?? t('metrics.productsRanking.title')
  const resolvedSubtitle = subtitle ?? t('metrics.productsRanking.subtitle')

  return (
    <MetricsCardShell
      title={resolvedTitle}
      subtitle={resolvedSubtitle}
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
          aria-label={t('metrics.productsRanking.viewFullReportAria')}
        >
          {t('metrics.productsRanking.viewFullReport')} <ArrowForward fontSize="small" aria-hidden />
        </Link>
      }
    >
      <Stack direction="row" spacing={2} sx={{ overflowX: 'auto', pb: 0.5 }}>
        {items.map((it) => (
          <RankingProductTile key={`${it.rank}-${it.name}`} {...it} />
        ))}
      </Stack>
      <Typography variant="caption" sx={{ color: nc.on_surface_variant, fontWeight: 600, mt: 2, display: 'block' }}>
        {t('metrics.productsRanking.footnoteMock')}
      </Typography>
    </MetricsCardShell>
  )
}

