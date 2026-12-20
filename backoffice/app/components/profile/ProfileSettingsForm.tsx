'use client'

import { useMemo, useRef, useState } from 'react'

import PhotoCameraOutlined from '@mui/icons-material/PhotoCameraOutlined'

import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'
import { withCacheBust } from '@/app/lib/ui/cache-bust'
import type { UpdateMyProfilePayload } from '@/app/lib/profile/update-my-profile'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export type ProfileSettingsFormProps = {
  profile: AdminUserProfileRow
  loading?: boolean
  errorMessage?: string | null
  onSubmit: (payload: UpdateMyProfilePayload) => void
  onCancel?: () => void
}

type TextFieldKey = 'firstName' | 'lastName' | 'username' | 'dni' | 'location'

export function ProfileSettingsForm({
  profile,
  loading = false,
  errorMessage = null,
  onSubmit,
  onCancel,
}: ProfileSettingsFormProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()

  const initialValues = useMemo(
    () => ({
      firstName: profile.firstName ?? '',
      lastName: profile.lastName ?? '',
      username: profile.username ?? '',
      dni: profile.dni === '—' ? '' : (profile.dni ?? ''),
      location: profile.location ?? '',
    }),
    [profile],
  )

  const [values, setValues] = useState(initialValues)
  const [touchedErrors, setTouchedErrors] = useState<Record<TextFieldKey, boolean>>({
    firstName: false,
    lastName: false,
    username: false,
    dni: false,
    location: false,
  })

  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const setField = (key: TextFieldKey, value: string) => {
    setValues((v) => ({ ...v, [key]: value }))
    if (touchedErrors[key] && value.trim()) {
      setTouchedErrors((e) => ({ ...e, [key]: false }))
    }
  }

  const handlePickImage = () => fileInputRef.current?.click()

  const handleImageChange = (file: File | null) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setImageError(t('settings.form.image.invalidType'))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError(t('settings.form.image.tooLarge'))
      return
    }
    setImageError(null)
    setImageFile(file)
    setImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(file)
    })
  }

  const handleSubmit = () => {
    const required: TextFieldKey[] = ['firstName', 'lastName', 'username']
    const nextErrors = { ...touchedErrors }
    let hasError = false
    for (const key of required) {
      const empty = !values[key].trim()
      nextErrors[key] = empty
      if (empty) hasError = true
    }
    setTouchedErrors(nextErrors)
    if (hasError) return

    onSubmit({
      username: values.username,
      email: profile.email ?? '',
      firstName: values.firstName,
      lastName: values.lastName,
      dni: values.dni,
      location: values.location,
      imageUri: profile.imageUri,
      imageFile,
    })
  }

  const avatarSrc = imagePreview ?? withCacheBust(profile.imageUri, profile.updatedAt)

  const dirty =
    imageFile !== null ||
    (Object.keys(initialValues) as TextFieldKey[]).some(
      (key) => values[key].trim() !== initialValues[key].trim(),
    )

  return (
    <Box
      component="section"
      aria-label={t('settings.title')}
      sx={{
        borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
        border: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
        bgcolor: nc.surface_container_lowest,
        boxShadow: theme.stitch.editorialShadow,
        p: { xs: 2.5, sm: 3 },
        maxWidth: 640,
      }}
    >
      <Stack
        component="form"
        spacing={2.5}
        onSubmit={(e) => {
          e.preventDefault()
          handleSubmit()
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <Avatar
            src={avatarSrc}
            alt=""
            sx={{
              width: 72,
              height: 72,
              fontWeight: 800,
              bgcolor: alpha(theme.palette.primary.main, 0.12),
              color: 'primary.main',
            }}
          />
          <Stack spacing={0.75} alignItems="flex-start">
            <Button
              type="button"
              variant="outlined"
              size="small"
              startIcon={<PhotoCameraOutlined fontSize="small" aria-hidden />}
              onClick={handlePickImage}
              disabled={loading}
              sx={{ fontWeight: 700 }}
            >
              {t('settings.form.image.change')}
            </Button>
            <Typography variant="caption" color="text.secondary">
              {imageError ?? t('settings.form.image.hint')}
            </Typography>
          </Stack>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            aria-label={t('settings.form.image.label')}
            onChange={(e) => handleImageChange(e.target.files?.[0] ?? null)}
          />
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            fullWidth
            label={t('settings.form.firstName')}
            value={values.firstName}
            onChange={(e) => setField('firstName', e.target.value)}
            error={touchedErrors.firstName}
            helperText={touchedErrors.firstName ? t('settings.form.required') : ' '}
            disabled={loading}
          />
          <TextField
            fullWidth
            label={t('settings.form.lastName')}
            value={values.lastName}
            onChange={(e) => setField('lastName', e.target.value)}
            error={touchedErrors.lastName}
            helperText={touchedErrors.lastName ? t('settings.form.required') : ' '}
            disabled={loading}
          />
        </Stack>

        <TextField
          fullWidth
          label={t('settings.form.username')}
          value={values.username}
          onChange={(e) => setField('username', e.target.value)}
          error={touchedErrors.username}
          helperText={touchedErrors.username ? t('settings.form.required') : ' '}
          disabled={loading}
        />

        <TextField
          fullWidth
          label={t('settings.form.email')}
          value={profile.email ?? ''}
          helperText={t('settings.form.emailHelp')}
          disabled
          slotProps={{ input: { readOnly: true } }}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            fullWidth
            label={t('settings.form.dni')}
            value={values.dni}
            onChange={(e) => setField('dni', e.target.value)}
            disabled={loading}
          />
          <TextField
            fullWidth
            label={t('settings.form.location')}
            value={values.location}
            onChange={(e) => setField('location', e.target.value)}
            disabled={loading}
          />
        </Stack>

        {errorMessage ? (
          <Alert severity="error" variant="outlined">
            {errorMessage}
          </Alert>
        ) : null}

        <Stack direction="row" spacing={1.5} justifyContent="flex-end">
          {onCancel ? (
            <Button type="button" variant="text" color="inherit" onClick={onCancel} disabled={loading}>
              {t('settings.form.cancel')}
            </Button>
          ) : null}
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={loading || !dirty}
            aria-busy={loading}
            startIcon={loading ? <CircularProgress color="inherit" size={18} aria-hidden /> : undefined}
            sx={{ minWidth: loading ? 170 : undefined, fontWeight: 700 }}
          >
            {loading ? t('common.processing') : t('settings.form.save')}
          </Button>
        </Stack>
      </Stack>
    </Box>
  )
}
