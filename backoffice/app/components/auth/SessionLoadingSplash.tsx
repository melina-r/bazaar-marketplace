'use client'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import dynamic from 'next/dynamic'

import { useTranslations } from '@/app/i18n/use-translations'

/** Ver `app/assets/lottie/ATTRIBUTION.txt` por licencia del JSON (export LottieFiles). */
import tiendaSplashAnimation from '@/app/assets/lottie/Tienda.json'

const Lottie = dynamic(() => import('lottie-react').then((mod) => mod.default), {
  ssr: false,
  loading: () => <Box sx={{ width: '100%', height: '100%' }} />,
})

export type SessionLoadingSplashProps = {
  /**
   * `fullscreen`: restaurar sesión / entrar al panel (fuera de `/login`).
   * `overlay`: encima de la tarjeta de login mientras el BFF valida el token.
   * `panel`: área de contenido (p. ej. detalle de producto) sin ocupar toda la ventana.
   */
  variant?: 'fullscreen' | 'overlay' | 'panel'
}

export function SessionLoadingSplash({ variant = 'fullscreen' }: SessionLoadingSplashProps) {
  const { t } = useTranslations()
  const isOverlay = variant === 'overlay'
  const isPanel = variant === 'panel'
  const lottiePx = isOverlay ? { xs: 120, sm: 140 } : isPanel ? { xs: 140, sm: 168 } : { xs: 200, sm: 240 }

  const caption = isOverlay
    ? t('login.verifying')
    : isPanel
      ? t('session.loadingProduct')
      : t('session.enteringPanel')

  const inner = (
    <Stack spacing={2} alignItems="center" sx={{ px: 3, maxWidth: isOverlay ? 280 : 360 }}>
      <Box sx={{ width: lottiePx, height: lottiePx }}>
        <Lottie animationData={tiendaSplashAnimation} loop style={{ width: '100%', height: '100%' }} />
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, textAlign: 'center' }}>
        {caption}
      </Typography>
    </Stack>
  )

  if (isOverlay) {
    return (
      <Box
        role="status"
        aria-label={t('session.aria.verifyingAccess')}
        sx={{
          position: 'absolute',
          inset: 0,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: (theme) => alpha(theme.palette.background.default, 0.9),
          backdropFilter: 'blur(10px)',
        }}
      >
        {inner}
      </Box>
    )
  }

  return (
    <Box
      role="status"
      aria-label={isPanel ? t('session.aria.loadingProductDetail') : t('session.aria.loadingSession')}
      sx={{
        flex: isPanel ? 1 : undefined,
        minHeight: isPanel ? 'min(72vh, 560px)' : '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        px: isPanel ? 2 : undefined,
      }}
    >
      {inner}
    </Box>
  )
}
