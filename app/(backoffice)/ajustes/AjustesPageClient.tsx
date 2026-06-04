'use client'

import { useCallback, useState } from 'react'

import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'
import { ProfileSettingsForm } from '@/app/components/profile/ProfileSettingsForm'
import { useTranslations } from '@/app/i18n/use-translations'
import { RequireNonSuperAdmin } from '@/app/lib/auth/require-non-superadmin'
import { updateMyProfile, type UpdateMyProfilePayload } from '@/app/lib/profile/update-my-profile'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import { useMyProfile } from '@/app/lib/query/use-my-profile'

const eyebrowSx = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.2em',
  color: 'primary.main',
}

export function AjustesPageClient() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslations()

  const { data, isPending, isError, refetch } = useMyProfile()
  const [formError, setFormError] = useState<string | null>(null)
  const [snackbarOpen, setSnackbarOpen] = useState(false)

  const profileId = data?.id

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateMyProfilePayload) => {
      if (profileId === undefined) throw new Error('PROFILE_ID_MISSING')
      return updateMyProfile(profileId, payload)
    },
    onSuccess: async (updated) => {
      setFormError(null)
      // Dato inmediato + refetch del canónico (`/me`) para tomar la nueva URL de imagen si cambió.
      queryClient.setQueryData(adminQueryKeys.myProfile(), updated)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.myProfile() }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'user-profiles'] }),
      ])
      setSnackbarOpen(true)
      router.push('/perfil')
    },
    onError: (e: unknown) => {
      setFormError(e instanceof Error && e.message !== 'PROFILE_ID_MISSING' ? e.message : t('settings.feedback.failed'))
    },
  })

  const handleSubmit = useCallback(
    (payload: UpdateMyProfilePayload) => {
      setFormError(null)
      updateMutation.mutate(payload)
    },
    [updateMutation],
  )

  return (
    <RequireNonSuperAdmin>
      <Box sx={{ bgcolor: 'background.default', color: 'text.primary', width: '100%', py: { xs: 2, sm: 3 } }}>
        <Stack spacing={3}>
        <Stack spacing={1}>
          <Typography component="span" sx={eyebrowSx}>
            {t('settings.eyebrow')}
          </Typography>
          <Typography
            component="h2"
            variant="h4"
            sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.03em' }}
          >
            {t('settings.title')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560 }}>
            {t('settings.subtitle')}
          </Typography>
        </Stack>

        {isPending ? (
          <BackofficeRouteLoading />
        ) : isError ? (
          <Alert
            severity="error"
            variant="outlined"
            action={
              <Button color="inherit" size="small" onClick={() => void refetch()}>
                {t('settings.retry')}
              </Button>
            }
          >
            {t('settings.loadError')}
          </Alert>
        ) : (
          <ProfileSettingsForm
            profile={data}
            loading={updateMutation.isPending}
            errorMessage={formError}
            onSubmit={handleSubmit}
            onCancel={() => router.push('/perfil')}
          />
        )}
      </Stack>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return
          setSnackbarOpen(false)
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbarOpen(false)}
          severity="success"
          variant="filled"
          elevation={6}
          sx={{ minWidth: { xs: 'min(92vw, 360px)', sm: 360 }, alignItems: 'center' }}
        >
          {t('settings.feedback.success')}
        </Alert>
      </Snackbar>
      </Box>
    </RequireNonSuperAdmin>
  )
}
