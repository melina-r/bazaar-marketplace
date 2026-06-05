'use client'

import ArrowForward from '@mui/icons-material/ArrowForward'
import Visibility from '@mui/icons-material/Visibility'
import VisibilityOff from '@mui/icons-material/VisibilityOff'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import { useState } from 'react'

import {
  bazaarStitchCardBorderRadiusPx,
  bazaarStitchLoginGoogleIconSrc,
  bazaarStitchLoginHeroImageSrc,
} from '@/app/design-tokens/bazaar-stitch'
import { SessionLoadingSplash } from '@/app/components/auth/SessionLoadingSplash'
import { useOptionalAuth } from '@/app/lib/auth/auth-context'
import { useTranslations } from '@/app/i18n/use-translations'

export type LoginFormValues = {
  email: string
  password: string
}

export type LoginProps = {
  errorMessage?: string | null
  onSubmit?: (values: LoginFormValues) => void | Promise<void>
  onGoogleClick?: () => void | Promise<void>
  /** Ruta de la pantalla pública de recuperación de contraseña. */
  forgotPasswordHref?: string
}

const labelSx = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.2em',
  color: 'primary.main',
}

const filledInputSx = (surfaceContainer: string) => ({
  '& .MuiFilledInput-root': {
    backgroundColor: surfaceContainer,
    borderRadius: '8px 8px 0 0',
    '&:hover': { backgroundColor: surfaceContainer },
    '&.Mui-focused': { backgroundColor: surfaceContainer },
    '&::before': { borderBottomColor: 'transparent' },
    '&:hover::before': { borderBottomColor: 'transparent' },
    '&::after': { borderBottomWidth: 2, borderBottomColor: 'primary.main' },
  },
})

/**
 * Pantalla de ingreso al panel (diseño Bazaar / tokens en `app/design-tokens/bazaar-stitch.ts`).
 */
export function Login({
  errorMessage,
  onSubmit,
  onGoogleClick,
  forgotPasswordHref = '/forgot-password',
}: LoginProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const auth = useOptionalAuth()
  const { t } = useTranslations()
  const sessionBusy = auth?.state.status === 'loading'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const formBusy = submitting || sessionBusy
  const primaryCtaLabel = submitting
    ? t('login.submitting')
    : sessionBusy
      ? t('login.verifying')
      : t('login.submit')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!onSubmit || formBusy) return
    setSubmitting(true)
    try {
      await onSubmit({ email, password })
    } finally {
      setSubmitting(false)
    }
  }

  const surfaceContainer = nc.surface_container
  const trimmedEmail = email.trim()
  const forgotHref = trimmedEmail
    ? `${forgotPasswordHref}?email=${encodeURIComponent(trimmedEmail)}`
    : forgotPasswordHref

  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        bgcolor: 'background.default',
        color: 'text.primary',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          display: { xs: 'none', lg: 'block' },
          position: 'fixed',
          top: 0,
          right: 0,
          width: '33.333%',
          height: '100%',
          bgcolor: nc.surface_container_low,
          opacity: 0.5,
          zIndex: 0,
        }}
      />
      <Box
        sx={{
          position: 'fixed',
          bottom: -96,
          left: -96,
          width: 384,
          height: 384,
          borderRadius: '50%',
          bgcolor: alpha(nc.primary, 0.05),
          filter: 'blur(48px)',
          zIndex: 0,
        }}
      />

      <Stack
        component="main"
        direction={{ xs: 'column', md: 'row' }}
        sx={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: 1000,
          alignItems: 'stretch',
          bgcolor: nc.surface_container_lowest,
          borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
          overflow: 'hidden',
          boxShadow: theme.stitch.editorialShadow,
        }}
      >
        {sessionBusy ? <SessionLoadingSplash variant="overlay" /> : null}
        <Box
          sx={{
            display: { xs: 'none', md: 'block' },
            position: 'relative',
            flex: '0 0 41.666%',
            minHeight: { md: 520 },
          }}
        >
          <Box
            component="img"
            src={bazaarStitchLoginHeroImageSrc}
            alt=""
            sx={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              bgcolor: alpha(nc.primary, 0.1),
              mixBlendMode: 'multiply',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              bottom: 48,
              right: -32,
              p: 4,
              maxWidth: 280,
              bgcolor: alpha(nc.surface_container_lowest, 0.8),
              backdropFilter: 'blur(12px)',
              transform: 'rotate(1deg)',
              borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
            }}
          >
            <Typography
              sx={{
                fontFamily: theme.typography.h2.fontFamily,
                color: 'primary.main',
                fontWeight: 700,
                fontSize: '1.25rem',
                letterSpacing: '-0.02em',
                lineHeight: 1.25,
              }}
            >
              {t('login.heroQuote')}
            </Typography>
            <Box
              sx={{
                mt: 2,
                height: 4,
                width: 48,
                bgcolor: 'primary.light',
                borderRadius: 1,
              }}
            />
          </Box>
        </Box>

        <Box
          sx={{
            flex: 1,
            px: { xs: 3, sm: 5, md: 6, lg: 8 },
            py: { xs: 5, md: 6, lg: 8 },
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <Box component="header" sx={{ mb: 6 }}>
            <Typography
              component="h1"
              sx={{
                fontFamily: theme.typography.h1.fontFamily,
                fontSize: { xs: '1.75rem', sm: '1.875rem' },
                fontWeight: 900,
                color: 'primary.main',
                letterSpacing: '-0.04em',
                textTransform: 'uppercase',
                lineHeight: 1,
              }}
            >
              Bazaar
            </Typography>
            <Typography
              sx={{
                mt: 0.5,
                fontFamily: theme.typography.subtitle1.fontFamily,
                color: 'text.secondary',
                fontWeight: 600,
                fontSize: '0.875rem',
                letterSpacing: '-0.01em',
              }}
            >
              {t('login.tagline')}
            </Typography>
          </Box>

          <Box component="section">
            <Stack spacing={4}>
              <Stack spacing={1}>
                <Typography component="h2" variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {t('login.titleGreeting')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t('login.subtitleForm')}
                </Typography>
              </Stack>

              {errorMessage ? (
                <Alert severity="error" role="alert">
                  {errorMessage}
                </Alert>
              ) : null}

              <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={3}>
                  <Stack spacing={0.75}>
                    <Typography component="label" htmlFor="login-email" sx={labelSx}>
                      {t('login.emailLabel')}
                    </Typography>
                    <TextField
                      id="login-email"
                      name="email"
                      type="email"
                      hiddenLabel
                      placeholder="usuario@bazaar.com.ar"
                      autoComplete="email"
                      required
                      fullWidth
                      variant="filled"
                      value={email}
                      onChange={(ev) => setEmail(ev.target.value)}
                      disabled={formBusy}
                      sx={filledInputSx(surfaceContainer)}
                    />
                  </Stack>

                  <Stack spacing={0.75}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                      <Typography component="label" htmlFor="login-password" sx={labelSx}>
                        {t('login.passwordLabel')}
                      </Typography>
                      <Link
                        href={forgotHref}
                        underline="hover"
                        sx={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: nc.tertiary,
                        }}
                      >
                        {t('login.forgotPassword')}
                      </Link>
                    </Stack>
                    <TextField
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      hiddenLabel
                      placeholder="••••••••"
                      autoComplete="current-password"
                      required
                      fullWidth
                      variant="filled"
                      value={password}
                      onChange={(ev) => setPassword(ev.target.value)}
                      disabled={formBusy}
                      slotProps={{
                        input: {
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                                aria-pressed={showPassword}
                                edge="end"
                                size="small"
                                onClick={() => setShowPassword((v) => !v)}
                                onMouseDown={(e) => e.preventDefault()}
                              >
                                {showPassword ? (
                                  <VisibilityOff fontSize="small" aria-hidden />
                                ) : (
                                  <Visibility fontSize="small" aria-hidden />
                                )}
                              </IconButton>
                            </InputAdornment>
                          ),
                        },
                      }}
                      sx={filledInputSx(surfaceContainer)}
                    />
                  </Stack>

                  <Stack spacing={2} sx={{ pt: 2 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      fullWidth
                      disabled={formBusy}
                      sx={{
                        py: 2,
                        fontFamily: theme.typography.button.fontFamily,
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        color: nc.on_primary,
                        backgroundImage: theme.stitch.mainCtaGradient,
                        boxShadow: `0 10px 15px -3px ${alpha(nc.primary, 0.2)}`,
                        '&:hover': {
                          backgroundImage: theme.stitch.mainCtaGradient,
                          opacity: 0.96,
                          boxShadow: `0 12px 20px -4px ${alpha(nc.primary, 0.25)}`,
                        },
                      }}
                    >
                      <span>{primaryCtaLabel}</span>
                      {!formBusy ? (
                        <ArrowForward sx={{ fontSize: 18, ml: 0.75 }} aria-hidden />
                      ) : null}
                    </Button>

                    <Stack direction="row" alignItems="center" spacing={2} sx={{ py: 1 }}>
                      <Box sx={{ flex: 1, height: '1px', bgcolor: nc.surface_variant }} />
                      <Typography
                        sx={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: 'text.secondary',
                          textTransform: 'uppercase',
                          letterSpacing: '0.2em',
                        }}
                      >
                        {t('login.orAlso')}
                      </Typography>
                      <Box sx={{ flex: 1, height: '1px', bgcolor: nc.surface_variant }} />
                    </Stack>

                    <Button
                      type="button"
                      fullWidth
                      size="large"
                      disabled={formBusy}
                      onClick={() => void onGoogleClick?.()}
                      sx={{
                        py: 2,
                        fontFamily: theme.typography.button.fontFamily,
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        bgcolor: nc.secondary_container,
                        color: theme.palette.mode === 'dark' ? nc.on_surface : nc.on_secondary_container,
                        '&:hover': {
                          bgcolor:
                            theme.palette.mode === 'dark'
                              ? alpha(nc.secondary_container, 0.8)
                              : nc.secondary_fixed_dim,
                        },
                      }}
                    >
                      <Box
                        component="img"
                        src={bazaarStitchLoginGoogleIconSrc}
                        alt=""
                        sx={{ width: 20, height: 20, mr: 1, objectFit: 'contain' }}
                      />
                      {t('login.google')}
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            </Stack>
          </Box>

          <Box
            component="footer"
            sx={{
              mt: 6,
              pt: 4,
              borderTop: `1px solid ${alpha(nc.outline_variant, 0.3)}`,
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
              {t('login.footerNote')} <strong>{t('login.footerCompany')}</strong>
            </Typography>
          </Box>
        </Box>
      </Stack>
    </Box>
  )
}
