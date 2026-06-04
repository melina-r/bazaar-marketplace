'use client'

import ArrowBack from '@mui/icons-material/ArrowBack'
import CheckCircleOutline from '@mui/icons-material/CheckCircleOutline'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import { useState } from 'react'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type ForgotPasswordViewProps = {
  /** Envía el correo de recuperación. Debe lanzar `Error` (mensaje localizado) si falla. */
  onSubmit: (email: string) => Promise<void>
  /** Email a precargar (p. ej. llega por `?email=` desde el login). */
  initialEmail?: string
  /** Destino del enlace "Volver al inicio de sesión". */
  backHref?: string
}

const labelSx = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.2em',
  color: 'primary.main',
}

export function ForgotPasswordView({
  onSubmit,
  initialEmail = '',
  backHref = '/login',
}: ForgotPasswordViewProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  const [email, setEmail] = useState(initialEmail)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    const trimmed = email.trim()
    if (!trimmed) {
      setError(t('login.forgot.emailRequired'))
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit(trimmed)
      setSentTo(trimmed)
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t('auth.errors.resetFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  const surfaceContainer = nc.surface_container
  const success = sentTo !== null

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

      <Box
        component="main"
        sx={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: 440,
          bgcolor: nc.surface_container_lowest,
          borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
          boxShadow: theme.stitch.editorialShadow,
          px: { xs: 3, sm: 6 },
          py: { xs: 5, sm: 6 },
        }}
      >
        <Box component="header" sx={{ mb: 4 }}>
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

        <Stack spacing={3}>
          <Stack spacing={1}>
            <Typography component="h2" variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>
              {t('login.forgot.title')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('login.forgot.description')}
            </Typography>
          </Stack>

          {success ? (
            <Stack spacing={3}>
              <Alert
                severity="success"
                icon={<CheckCircleOutline fontSize="inherit" />}
                role="status"
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {t('login.forgot.successTitle')}
                </Typography>
                <Typography variant="body2">
                  {t('login.forgot.success', { email: sentTo ?? '' })}
                </Typography>
              </Alert>
              <Button
                component={Link}
                href={backHref}
                variant="contained"
                size="large"
                fullWidth
                startIcon={<ArrowBack />}
                sx={{
                  py: 1.75,
                  fontFamily: theme.typography.button.fontFamily,
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  color: nc.on_primary,
                  backgroundImage: theme.stitch.mainCtaGradient,
                  '&:hover': { backgroundImage: theme.stitch.mainCtaGradient, opacity: 0.96 },
                }}
              >
                {t('login.forgot.backToLogin')}
              </Button>
            </Stack>
          ) : (
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={3}>
                {error ? (
                  <Alert severity="error" role="alert">
                    {error}
                  </Alert>
                ) : null}

                <Stack spacing={0.75}>
                  <Typography component="label" htmlFor="forgot-email" sx={labelSx}>
                    {t('login.forgot.emailLabel')}
                  </Typography>
                  <TextField
                    id="forgot-email"
                    name="email"
                    type="email"
                    hiddenLabel
                    placeholder="usuario@bazaar.com.ar"
                    autoComplete="email"
                    autoFocus
                    required
                    fullWidth
                    variant="filled"
                    value={email}
                    onChange={(ev) => setEmail(ev.target.value)}
                    disabled={submitting}
                    sx={{
                      '& .MuiFilledInput-root': {
                        backgroundColor: surfaceContainer,
                        borderRadius: '8px 8px 0 0',
                        '&:hover': { backgroundColor: surfaceContainer },
                        '&.Mui-focused': { backgroundColor: surfaceContainer },
                        '&::before': { borderBottomColor: 'transparent' },
                        '&:hover::before': { borderBottomColor: 'transparent' },
                        '&::after': { borderBottomWidth: 2, borderBottomColor: 'primary.main' },
                      },
                    }}
                  />
                </Stack>

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={submitting}
                  sx={{
                    py: 1.75,
                    fontFamily: theme.typography.button.fontFamily,
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    color: nc.on_primary,
                    backgroundImage: theme.stitch.mainCtaGradient,
                    boxShadow: `0 10px 15px -3px ${alpha(nc.primary, 0.2)}`,
                    '&:hover': {
                      backgroundImage: theme.stitch.mainCtaGradient,
                      opacity: 0.96,
                    },
                  }}
                >
                  {submitting ? t('login.forgot.sending') : t('login.forgot.submit')}
                </Button>

                <Box sx={{ textAlign: 'center' }}>
                  <Link
                    href={backHref}
                    underline="hover"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.5,
                      fontSize: 13,
                      fontWeight: 700,
                      color: nc.tertiary,
                    }}
                  >
                    <ArrowBack sx={{ fontSize: 16 }} aria-hidden />
                    {t('login.forgot.backToLogin')}
                  </Link>
                </Box>
              </Stack>
            </Box>
          )}
        </Stack>
      </Box>
    </Box>
  )
}
