'use client'

import { useRouter } from 'next/navigation'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'
import { PageHeader } from '@/app/components/PageHeader'
import { ProfileView } from '@/app/components/profile/ProfileView'
import { useTranslations } from '@/app/i18n/use-translations'
import { useOptionalAuth } from '@/app/lib/auth/auth-context'
import { RequireNonSuperAdmin } from '@/app/lib/auth/require-non-superadmin'
import { useMyProfile } from '@/app/lib/query/use-my-profile'

export function PerfilPageClient() {
  const router = useRouter()
  const { t } = useTranslations()
  const auth = useOptionalAuth()
  const isSuperAdmin = auth?.state.status === 'signed-in' ? auth.state.isSuperAdmin : false
  const roleLabel = t(isSuperAdmin ? 'shell.userMenu.roleSuperadmin' : 'shell.userMenu.roleAdmin')

  const { data, isPending, isError, refetch } = useMyProfile()

  return (
    <RequireNonSuperAdmin>
      <Box sx={{ bgcolor: 'background.default', color: 'text.primary', width: '100%', py: { xs: 2, sm: 3 } }}>
        <Stack spacing={3}>
        <PageHeader
          eyebrow={t('profile.eyebrow')}
          title={t('profile.title')}
          subtitle={t('profile.subtitle')}
        />

        {isPending ? (
          <BackofficeRouteLoading />
        ) : isError ? (
          <Alert
            severity="error"
            variant="outlined"
            action={
              <Button color="inherit" size="small" onClick={() => void refetch()}>
                {t('profile.retry')}
              </Button>
            }
          >
            {t('profile.loadError')}
          </Alert>
        ) : (
          <ProfileView
            profile={data}
            roleLabel={roleLabel}
            isSuperAdmin={isSuperAdmin}
            onEditClick={() => router.push('/ajustes')}
          />
        )}
        </Stack>
      </Box>
    </RequireNonSuperAdmin>
  )
}
