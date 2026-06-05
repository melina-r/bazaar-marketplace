'use client'

import RefreshRounded from '@mui/icons-material/RefreshRounded'
import SignalWifiStatusbarConnectedNoInternet4Rounded from '@mui/icons-material/SignalWifiStatusbarConnectedNoInternet4Rounded'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type MetricsErrorCardProps = {
  /** Mensaje principal del error (ya traducido). */
  message: string
  /** Si se provee, muestra un botón de reintento. */
  onRetry?: () => void
  /** Deshabilita el botón mientras se está reintentando. */
  retrying?: boolean
}

/**
 * Estado de error con la silueta de una card de métricas: ícono en badge,
 * mensaje y acción de reintento. Reemplaza el `Alert` plano para mantener
 * coherencia visual con el resto del dashboard.
 */
export function MetricsErrorCard({ message, onRetry, retrying = false }: MetricsErrorCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()
  const accent = theme.palette.warning.main

  return (
    <Card
      role="alert"
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx * 1.5}px`,
        border: `1px solid ${alpha(accent, theme.palette.mode === 'dark' ? 0.4 : 0.45)}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow:
          theme.palette.mode === 'dark'
            ? `0px 12px 32px ${alpha(nc.inverse_surface, 0.18)}`
            : theme.stitch.editorialShadow,
        overflow: 'hidden',
      }}
    >
      <CardContent sx={{ p: { xs: 3, sm: 4 }, '&:last-child': { pb: { xs: 3, sm: 4 } } }}>
        <Stack spacing={2} alignItems="center" textAlign="center" sx={{ minHeight: 180, justifyContent: 'center' }}>
          <Box
            aria-hidden
            sx={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              bgcolor: alpha(accent, theme.palette.mode === 'dark' ? 0.2 : 0.14),
              color: accent,
            }}
          >
            <SignalWifiStatusbarConnectedNoInternet4Rounded />
          </Box>

          <Typography variant="body2" sx={{ fontWeight: 700, color: nc.on_surface, maxWidth: 320 }}>
            {message}
          </Typography>

          {onRetry ? (
            <Button
              type="button"
              variant="outlined"
              size="small"
              startIcon={<RefreshRounded fontSize="small" aria-hidden />}
              onClick={onRetry}
              disabled={retrying}
              sx={{ fontWeight: 800, borderRadius: 999, px: 2 }}
            >
              {t('common.retry')}
            </Button>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  )
}
