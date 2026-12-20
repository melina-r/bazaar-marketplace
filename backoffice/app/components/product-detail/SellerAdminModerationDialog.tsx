'use client'

import BlockRounded from '@mui/icons-material/BlockRounded'
import Close from '@mui/icons-material/Close'
import LockOpenRounded from '@mui/icons-material/LockOpenRounded'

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

export type SellerAdminModerationMode = 'block' | 'activate'

export type SellerAdminModerationDialogProps = {
  open: boolean
  sellerName: string
  mode: SellerAdminModerationMode
  loading?: boolean
  onClose: () => void
  onConfirm: () => void
}

export function SellerAdminModerationDialog({
  open,
  sellerName,
  mode,
  loading = false,
  onClose,
  onConfirm,
}: SellerAdminModerationDialogProps) {
  const { t } = useTranslations()
  const theme = useTheme()
  const isBlock = mode === 'block'
  const accent = isBlock ? theme.palette.error.main : theme.palette.success.main

  const title = isBlock ? t('products.detail.seller.moderation.block.title') : t('products.detail.seller.moderation.activate.title')
  const body = isBlock
    ? t('products.detail.seller.moderation.block.body', { sellerName })
    : t('products.detail.seller.moderation.activate.body', { sellerName })
  const confirm = isBlock ? t('products.detail.seller.moderation.block.confirm') : t('products.detail.seller.moderation.activate.confirm')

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
      aria-labelledby="seller-admin-moderation-title"
    >
      <DialogTitle
        id="seller-admin-moderation-title"
        sx={{ pr: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
          <Stack
            aria-hidden
            alignItems="center"
            justifyContent="center"
            sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: alpha(accent, 0.14), color: accent, flexShrink: 0 }}
          >
            {isBlock ? <BlockRounded fontSize="small" /> : <LockOpenRounded fontSize="small" />}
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
            {loading ? t('common.processing') : confirm}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  )
}
