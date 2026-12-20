'use client'

import { useCallback, useState } from 'react'

import { useMutation, useQueryClient } from '@tanstack/react-query'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'

import { CreateAdminUserCard } from '@/app/components/admin-users/CreateAdminUserCard'
import { PageHeader } from '@/app/components/PageHeader'
import { createAdminUser, CreateAdminUserError } from '@/app/lib/admin-create-user'
import { RequireSuperAdmin } from '@/app/lib/auth/require-superadmin'
import { useTranslations } from '@/app/i18n/use-translations'

type SnackbarState = { open: boolean; severity: 'success' | 'error'; message: string }

const INITIAL_SNACKBAR: SnackbarState = { open: false, severity: 'success', message: '' }

export function AdministradoresPageClient() {
  const queryClient = useQueryClient()
  const { t } = useTranslations()

  const [snackbar, setSnackbar] = useState<SnackbarState>(INITIAL_SNACKBAR)
  const [formError, setFormError] = useState<string | null>(null)
  const [resetSignal, setResetSignal] = useState(0)

  const closeSnackbar = useCallback(() => {
    setSnackbar((s) => ({ ...s, open: false }))
  }, [])

  const createAdminMutation = useMutation({
    mutationFn: (uid: string) => createAdminUser(uid),
    onSuccess: async (result) => {
      setFormError(null)
      setResetSignal((n) => n + 1)
      setSnackbar({
        open: true,
        severity: 'success',
        message: t('admins.feedback.success', { uid: result.uid }),
      })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
    },
    onError: (e: unknown) => {
      const message =
        e instanceof CreateAdminUserError && e.kind === 'not-found'
          ? t('admins.feedback.notFound')
          : t('admins.feedback.failed')
      setFormError(message)
    },
  })

  const handleSubmit = useCallback(
    (uid: string) => {
      setFormError(null)
      createAdminMutation.mutate(uid)
    },
    [createAdminMutation],
  )

  return (
    <RequireSuperAdmin>
      <Box sx={{ bgcolor: 'background.default', color: 'text.primary', width: '100%', py: { xs: 2, sm: 3 } }}>
      <Stack spacing={3}>
        <PageHeader
          eyebrow={t('admins.directory.eyebrow')}
          title={t('admins.directory.title')}
          subtitle={t('admins.directory.subtitle')}
        />

        <CreateAdminUserCard
          loading={createAdminMutation.isPending}
          errorMessage={formError}
          resetSignal={resetSignal}
          onSubmit={handleSubmit}
        />
      </Stack>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={snackbar.severity === 'success' ? 5000 : 8000}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return
          closeSnackbar()
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={closeSnackbar}
          severity={snackbar.severity}
          variant="filled"
          elevation={6}
          sx={{ minWidth: { xs: 'min(92vw, 360px)', sm: 360 }, alignItems: 'center' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
      </Box>
    </RequireSuperAdmin>
  )
}
