'use client'

import Close from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

export type ExportCsvSnackbarProps = {
  open: boolean
  title?: string
  description?: string
  onClose?: () => void
}

export function ExportCsvSnackbar({
  open,
  title = 'Generando CSV…',
  description = 'El reporte se descargará automáticamente.',
  onClose,
}: ExportCsvSnackbarProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <Snackbar
      open={open}
      onClose={(_, reason) => {
        if (reason === 'clickaway') return
        onClose?.()
      }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Box
        role="status"
        sx={{
          width: { xs: 'min(92vw, 520px)', sm: 520 },
          borderRadius: 999,
          bgcolor: alpha(nc.surface_container_lowest, 0.88),
          border: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
          boxShadow: theme.stitch.editorialShadow,
          px: 2,
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          backdropFilter: 'blur(10px)',
        }}
      >
        <Box
          aria-hidden
          sx={{
            width: 18,
            height: 18,
            borderRadius: 999,
            bgcolor: alpha(nc.primary, 0.18),
            border: `1px solid ${alpha(nc.primary, 0.35)}`,
          }}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 900, lineHeight: 1.1 }}>
            {title}
          </Typography>
          <Typography variant="caption" sx={{ color: nc.on_surface_variant, fontWeight: 600 }}>
            {description}
          </Typography>
        </Box>
        <IconButton aria-label="Cerrar" size="small" onClick={() => onClose?.()}>
          <Close fontSize="small" />
        </IconButton>
      </Box>
    </Snackbar>
  )
}

