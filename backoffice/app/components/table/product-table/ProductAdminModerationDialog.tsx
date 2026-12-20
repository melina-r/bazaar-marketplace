'use client'

import BlockRounded from '@mui/icons-material/BlockRounded'
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import Close from '@mui/icons-material/Close'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { useTranslations } from '@/app/i18n/use-translations'

export type ProductAdminModerationMode = 'block' | 'approve'

export type ProductAdminModerationDialogProps = {
  open: boolean
  productName: string
  mode: ProductAdminModerationMode
  loading?: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ProductAdminModerationDialog({
  open,
  productName,
  mode,
  loading = false,
  onClose,
  onConfirm,
}: ProductAdminModerationDialogProps) {
  const { t } = useTranslations()
  const theme = useTheme()
  const isBlock = mode === 'block'
  const accent = isBlock ? theme.palette.error.main : theme.palette.success.main

  const title = isBlock ? t('products.moderation.block.title') : t('products.moderation.approve.title')
  const body = isBlock
    ? t('products.moderation.block.body', { productName })
    : t('products.moderation.approve.body', { productName })

  const handleDialogClose = () => {
    if (loading) return
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleDialogClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="product-admin-moderation-title"
    >
      <DialogTitle
        id="product-admin-moderation-title"
        sx={{ pr: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
          <Stack
            aria-hidden
            alignItems="center"
            justifyContent="center"
            sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: alpha(accent, 0.14), color: accent, flexShrink: 0 }}
          >
            {isBlock ? <BlockRounded fontSize="small" /> : <CheckCircleRounded fontSize="small" />}
          </Stack>
          <Typography component="span" variant="h6" sx={{ fontWeight: 800 }}>
            {title}
          </Typography>
        </Stack>
        <IconButton
          type="button"
          aria-label={t('common.close')}
          onClick={() => {
            if (!loading) onClose()
          }}
          disabled={loading}
          edge="end"
          size="small"
        >
          <Close aria-hidden />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
          {body}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Stack direction="row" spacing={1.5} width="100%" justifyContent="flex-end" flexWrap="wrap" useFlexGap>
          <Button type="button" variant="outlined" onClick={() => !loading && onClose()} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            variant="contained"
            color={isBlock ? 'error' : 'primary'}
            onClick={() => onConfirm()}
            disabled={loading}
            aria-busy={loading}
            startIcon={loading ? <CircularProgress color="inherit" size={18} aria-hidden /> : undefined}
            sx={{ minWidth: loading ? 148 : undefined }}
          >
            {loading ? t('common.saving') : t('common.confirm')}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  )
}
