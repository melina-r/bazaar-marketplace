'use client'

import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type UnsavedChangesBarProps = {
  open: boolean
  saving?: boolean
  onDiscard?: () => void
  onSave?: () => void
}

export function UnsavedChangesBar({ open, saving, onDiscard, onSave }: UnsavedChangesBarProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  if (!open) return null

  return (
    <Paper
      elevation={0}
      role="region"
      aria-label={t('products.detail.unsaved.regionAria')}
      sx={{
        position: 'fixed',
        left: '50%',
        bottom: 22,
        transform: 'translateX(-50%)',
        width: 'min(720px, calc(100% - 32px))',
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        bgcolor: alpha(nc.inverse_surface, 0.95),
        color: nc.inverse_on_surface,
        border: `1px solid ${alpha(nc.inverse_on_surface, 0.14)}`,
        boxShadow: theme.stitch.editorialShadow,
        px: 2.5,
        py: 1.75,
        zIndex: theme.zIndex.snackbar,
      }}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between">
        <Typography sx={{ fontWeight: 800 }}>{t('products.detail.unsaved.message')}</Typography>

        <Stack direction="row" spacing={1} justifyContent={{ xs: 'flex-end', sm: 'flex-end' }}>
          <Button
            type="button"
            variant="text"
            onClick={onDiscard}
            sx={{ fontWeight: 900, textTransform: 'none', color: alpha(nc.inverse_on_surface, 0.9) }}
          >
            {t('products.detail.unsaved.discard')}
          </Button>
          <Button
            type="button"
            variant="contained"
            disabled={!onSave || Boolean(saving)}
            onClick={() => onSave?.()}
            sx={{
              fontWeight: 900,
              textTransform: 'none',
              borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
              color: nc.on_primary,
              bgcolor: 'primary.main',
              backgroundImage: 'none',
              '&:hover': { bgcolor: 'primary.dark', backgroundImage: 'none' },
            }}
          >
            {saving ? t('products.detail.unsaved.saving') : t('products.detail.unsaved.save')}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  )
}
