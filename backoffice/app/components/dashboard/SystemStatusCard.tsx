'use client'

import WarningAmber from '@mui/icons-material/WarningAmber'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type SystemStatusCardProps = {
  title: string
  description: string
  metricLabel: string
  metricValue: string
  severity?: 'ok' | 'attention'
}

export function SystemStatusCard({
  title,
  description,
  metricLabel,
  metricValue,
  severity = 'ok',
}: SystemStatusCardProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors
  const isAttention = severity === 'attention'

  const baseBg = isAttention ? nc.primary : nc.secondary
  const topBg = isAttention ? nc.on_primary_fixed_variant : nc.on_secondary_fixed_variant

  return (
    <Card
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, 0.35)}`,
        color: nc.inverse_on_surface,
        backgroundImage: `linear-gradient(160deg, ${topBg}, ${baseBg})`,
        boxShadow: theme.stitch.editorialShadow,
        height: '100%',
      }}
    >
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="space-between">
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 900, letterSpacing: '-0.01em' }}>
                {title}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.25, maxWidth: 420 }}>
                {description}
              </Typography>
            </Box>

            {isAttention ? (
              <WarningAmber fontSize="small" aria-label={t('dashboard.systemStatus.actionRequiredAria')} />
            ) : null}
          </Stack>

          <Stack direction="row" alignItems="baseline" justifyContent="space-between">
            <Typography variant="overline" sx={{ letterSpacing: '0.16em', opacity: 0.88, fontWeight: 900 }}>
              {metricLabel}
            </Typography>
            <Typography variant="overline" sx={{ letterSpacing: '0.16em', fontWeight: 900 }}>
              {metricValue}
            </Typography>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}

