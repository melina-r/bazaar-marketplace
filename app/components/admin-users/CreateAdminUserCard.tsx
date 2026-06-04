'use client'

import { useState } from 'react'

import AdminPanelSettingsOutlined from '@mui/icons-material/AdminPanelSettingsOutlined'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type CreateAdminUserCardProps = {
  loading?: boolean
  /** Mensaje de error del servidor (ya traducido por el padre) a mostrar inline. */
  errorMessage?: string | null
  /** Al cambiar de valor, limpia el campo (p. ej. el padre lo incrementa tras un grant exitoso). */
  resetSignal?: number
  onSubmit: (uid: string) => void
}

export function CreateAdminUserCard({
  loading = false,
  errorMessage = null,
  resetSignal = 0,
  onSubmit,
}: CreateAdminUserCardProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  const [uid, setUid] = useState('')
  const [validationError, setValidationError] = useState(false)

  // Limpieza del form cuando el padre lo pide (sincronización en render, sin effect).
  const [prevResetSignal, setPrevResetSignal] = useState(resetSignal)
  if (resetSignal !== prevResetSignal) {
    setPrevResetSignal(resetSignal)
    setUid('')
    setValidationError(false)
  }

  const handleSubmit = () => {
    const trimmed = uid.trim()
    if (!trimmed) {
      setValidationError(true)
      return
    }
    setValidationError(false)
    onSubmit(trimmed)
  }

  const helperText = validationError
    ? t('admins.form.uidRequired')
    : (errorMessage ?? t('admins.form.uidHelp'))
  const hasError = validationError || Boolean(errorMessage)

  return (
    <Box
      component="section"
      aria-label={t('admins.form.title')}
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow: theme.stitch.editorialShadow,
        p: { xs: 2.5, sm: 3 },
        maxWidth: 560,
      }}
    >
      <Stack
        component="form"
        spacing={2.25}
        onSubmit={(e) => {
          e.preventDefault()
          handleSubmit()
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            aria-hidden
            sx={{
              width: 40,
              height: 40,
              borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
              display: 'grid',
              placeItems: 'center',
              bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.22 : 0.12),
              color: 'primary.main',
              flexShrink: 0,
            }}
          >
            <AdminPanelSettingsOutlined fontSize="small" />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.01em' }}>
            {t('admins.form.title')}
          </Typography>
        </Stack>

        <TextField
          fullWidth
          value={uid}
          onChange={(e) => {
            setUid(e.target.value)
            if (validationError) setValidationError(false)
          }}
          label={t('admins.form.uidLabel')}
          placeholder={t('admins.form.uidPlaceholder')}
          error={hasError}
          helperText={helperText}
          disabled={loading}
          inputProps={{ 'aria-label': t('admins.form.uidLabel'), spellCheck: false }}
        />

        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={loading}
            aria-busy={loading}
            startIcon={loading ? <CircularProgress color="inherit" size={18} aria-hidden /> : undefined}
            sx={{ minWidth: loading ? 156 : undefined, fontWeight: 700 }}
          >
            {loading ? t('common.processing') : t('admins.form.submit')}
          </Button>
        </Box>
      </Stack>
    </Box>
  )
}
