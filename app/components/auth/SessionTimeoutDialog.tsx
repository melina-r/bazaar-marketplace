'use client'

import HourglassBottomRounded from '@mui/icons-material/HourglassBottomRounded'
import LogoutRounded from '@mui/icons-material/LogoutRounded'

import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'
import { formatIdleCountdown, idleCountdownProgress } from '@/app/lib/auth/idle-countdown'

export type SessionTimeoutDialogProps = {
  open: boolean
  /** Tiempo restante (ms) de la cuenta regresiva. */
  remainingMs: number
  /** Duración total (ms) del aviso; base para la barra de progreso. */
  totalMs: number
  /** El usuario decide continuar en sesión. */
  onStay: () => void
  /** El usuario cierra sesión inmediatamente. */
  onSignOut: () => void
}

export function SessionTimeoutDialog({
  open,
  remainingMs,
  totalMs,
  onStay,
  onSignOut,
}: SessionTimeoutDialogProps) {
  const theme = useTheme()
  const { t } = useTranslations()
  const nc = theme.stitch.namedColors

  const countdown = formatIdleCountdown(remainingMs)
  const progress = idleCountdownProgress(remainingMs, totalMs)

  return (
    <Dialog
      open={open}
      // No se cierra por backdrop/escape: la decisión debe ser explícita.
      onClose={() => {}}
      disableEscapeKeyDown
      maxWidth="xs"
      fullWidth
      aria-labelledby="session-timeout-title"
      slotProps={{
        paper: { sx: { borderRadius: `${bazaarStitchCardBorderRadiusPx}px` } },
        backdrop: { sx: { backdropFilter: 'blur(2px)' } },
      }}
    >
      <DialogTitle id="session-timeout-title" sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Stack
          aria-hidden
          alignItems="center"
          justifyContent="center"
          sx={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            bgcolor: alpha(theme.palette.warning.main, 0.15),
            color: 'warning.main',
            flexShrink: 0,
          }}
        >
          <HourglassBottomRounded fontSize="small" />
        </Stack>
        <Typography component="span" variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
          {t('shell.sessionTimeout.title')}
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {t('shell.sessionTimeout.description')}
          </Typography>

          <Stack spacing={1}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              {t('shell.sessionTimeout.countdown')}
            </Typography>
            <Typography
              role="timer"
              aria-label={t('shell.sessionTimeout.countdownAria')}
              variant="h3"
              sx={{ fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: 'text.primary', letterSpacing: '0.02em', lineHeight: 1.1 }}
            >
              {countdown}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={progress}
              aria-hidden
              sx={{
                height: 8,
                borderRadius: 999,
                bgcolor: alpha(nc.outline_variant, 0.5),
                '& .MuiLinearProgress-bar': { borderRadius: 999 },
              }}
            />
          </Stack>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Stack direction="row" spacing={1.5} width="100%" justifyContent="flex-end" flexWrap="wrap" useFlexGap>
          <Button
            type="button"
            variant="outlined"
            color="inherit"
            startIcon={<LogoutRounded aria-hidden />}
            onClick={onSignOut}
            sx={{ fontWeight: 700, textTransform: 'none' }}
          >
            {t('shell.sessionTimeout.signOut')}
          </Button>
          <Button
            type="button"
            variant="contained"
            color="primary"
            onClick={onStay}
            sx={{ fontWeight: 800, textTransform: 'none' }}
          >
            {t('shell.sessionTimeout.stay')}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  )
}
