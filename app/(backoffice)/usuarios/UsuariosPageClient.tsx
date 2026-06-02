'use client'

import { useCallback, useState } from 'react'

import { useMutation, useQueryClient } from '@tanstack/react-query'

import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'

import {
  UserAdminModerationDialog,
  type UserAdminModerationMode,
} from '@/app/components/table/user-table/UserAdminModerationDialog'
import { UsersDirectory } from '@/app/components/table/user-table/UsersDirectory'
import { setAdminUserProfileAdminStatus } from '@/app/lib/admin-user-profile-moderation'
import { useTranslations } from '@/app/i18n/use-translations'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

type ModerationState =
  | { open: false }
  | { open: true; user: AdminUserProfileRow; mode: UserAdminModerationMode }

type SnackbarState = { open: boolean; severity: 'success' | 'error'; message: string }

const INITIAL_SNACKBAR: SnackbarState = { open: false, severity: 'success', message: '' }

export function UsuariosPageClient() {
  const queryClient = useQueryClient()
  const { t } = useTranslations()

  const [moderation, setModeration] = useState<ModerationState>({ open: false })
  const [snackbar, setSnackbar] = useState<SnackbarState>(INITIAL_SNACKBAR)

  const closeModeration = useCallback(() => {
    setModeration((s) => (s.open ? { open: false } : s))
  }, [])

  const closeSnackbar = useCallback(() => {
    setSnackbar((s) => ({ ...s, open: false }))
  }, [])

  const moderationMutation = useMutation({
    mutationFn: async ({
      userProfileId,
      userId,
      target,
    }: {
      userProfileId: number
      userId: string
      target: 'allowed' | 'blocked'
    }) => {
      await setAdminUserProfileAdminStatus(userProfileId, userId, target)
    },
    onSuccess: async (_, variables) => {
      closeModeration()
      setSnackbar({
        open: true,
        severity: 'success',
        message:
          variables.target === 'blocked'
            ? t('users.feedback.blocked')
            : t('users.feedback.unblocked'),
      })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'user-profiles'] })
    },
    onError: (e: unknown) => {
      const message =
        e instanceof Error && e.message ? e.message : t('users.feedback.updateFailed')
      setSnackbar({ open: true, severity: 'error', message })
    },
  })

  const openModeration = useCallback((user: AdminUserProfileRow) => {
    const mode: UserAdminModerationMode = user.adminStatus === 'blocked' ? 'activate' : 'block'
    setModeration({ open: true, user, mode })
  }, [])

  const confirmModeration = useCallback(() => {
    if (!moderation.open) return
    const target = moderation.mode === 'block' ? 'blocked' : 'allowed'
    moderationMutation.mutate({ userProfileId: moderation.user.id, userId: moderation.user.userId, target })
  }, [moderation, moderationMutation])

  return (
    <>
      <UsersDirectory onAdminStatusActionClick={openModeration} />

      {moderation.open ? (
        <UserAdminModerationDialog
          open
          userFullName={`${moderation.user.firstName} ${moderation.user.lastName}`.trim()}
          mode={moderation.mode}
          loading={moderationMutation.isPending}
          onClose={closeModeration}
          onConfirm={confirmModeration}
        />
      ) : null}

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
    </>
  )
}
