'use client'

import Chip from '@mui/material/Chip'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type StatusChipProps = {
  blocked: boolean
}

export function StatusChip({ blocked }: StatusChipProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors

  const r = `${bazaarStitchShapeBorderRadiusPx}px`
  const base = {
    height: 28,
    fontWeight: 700,
    fontSize: 11,
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
    borderRadius: r,
  }

  const sx = blocked
    ? {
        ...base,
        bgcolor: nc.error_container,
        color: nc.on_error_container,
        border: 'none',
      }
    : {
        ...base,
        // En oscuro reforzamos el fondo beige para que el texto oscuro siga legible.
        bgcolor: alpha(nc.tertiary_fixed, theme.palette.mode === 'dark' ? 0.82 : 0.55),
        color: nc.on_tertiary_container,
        border: `1px solid ${alpha(nc.tertiary, 0.25)}`,
      }

  return (
    <Chip
      size="small"
      label={blocked ? t('common.status.blocked') : t('common.status.active')}
      sx={sx}
    />
  )
}
