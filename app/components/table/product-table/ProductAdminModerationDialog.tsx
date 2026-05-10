'use client'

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

export type ProductAdminModerationMode = 'block' | 'approve'

export type ProductAdminModerationDialogProps = {
  open: boolean
  productName: string
  mode: ProductAdminModerationMode
  loading?: boolean
  onClose: () => void
  onConfirm: () => void
}

function copy(mode: ProductAdminModerationMode, productName: string) {
  if (mode === 'block') {
    return {
      title: 'Bloquear por administración',
      body: `¿Confirmás que querés marcar «${productName}» como bloqueado por administración? Dejará de estar permitido en el catálogo.`,
      confirm: 'Aceptar',
    }
  }
  return {
    title: 'Permitir en catálogo',
    body: `¿Confirmás que querés marcar «${productName}» como permitido por administración?`,
    confirm: 'Aceptar',
  }
}

export function ProductAdminModerationDialog({
  open,
  productName,
  mode,
  loading = false,
  onClose,
  onConfirm,
}: ProductAdminModerationDialogProps) {
  const { title, body, confirm } = copy(mode, productName)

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
      slotProps={{
        backdrop: {
          sx: { backdropFilter: 'blur(2px)' },
        },
      }}
    >
      <DialogTitle
        id="product-admin-moderation-title"
        sx={{ pr: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}
      >
        <Typography component="span" variant="h6" sx={{ fontWeight: 800, pt: 0.25 }}>
          {title}
        </Typography>
        <IconButton
          type="button"
          aria-label="Cerrar"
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
            Cancelar
          </Button>
          <Button
            type="button"
            variant="contained"
            onClick={() => onConfirm()}
            disabled={loading}
            aria-busy={loading}
            startIcon={loading ? <CircularProgress color="inherit" size={18} aria-hidden /> : undefined}
            sx={{ minWidth: loading ? 148 : undefined }}
          >
            {loading ? 'Guardando…' : confirm}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  )
}
