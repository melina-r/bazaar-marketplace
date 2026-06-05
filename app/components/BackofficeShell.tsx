'use client'

import Box from '@mui/material/Box'
import { usePathname, useRouter } from 'next/navigation'

import { signOut as firebaseSignOut } from '@firebase/auth'

import { useCallback } from 'react'

import { AdminShell } from '@/app/components/AdminShell'
import { SessionTimeoutGuard } from '@/app/components/auth/SessionTimeoutGuard'
import { DashboardHeader } from '@/app/components/DashboardHeader'
import { Sidebar, type SidebarNavId } from '@/app/components/Sidebar'
import { useTranslations } from '@/app/i18n/use-translations'
import { useIsSuperAdmin, useOptionalAuth } from '@/app/lib/auth/auth-context'
import { getFirebaseAuth } from '@/app/lib/firebase/client'

const MOCK_AUTH_STORAGE_KEY = 'bazaar-admin:mock-auth'

function activeFromPath(pathname: string | null): SidebarNavId {
  if (!pathname) return 'dashboard'
  if (pathname.startsWith('/usuarios')) return 'users'
  if (pathname.startsWith('/productos')) return 'products'
  if (pathname.startsWith('/ordenes')) return 'orders'
  if (pathname.startsWith('/metricas')) return 'metrics'
  if (pathname.startsWith('/administradores')) return 'admins'
  return 'dashboard'
}

const routes: Record<SidebarNavId, string> = {
  dashboard: '/',
  users: '/usuarios',
  products: '/productos',
  orders: '/ordenes',
  metrics: '/metricas',
  admins: '/administradores',
}

export function BackofficeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useTranslations()
  const activeItem = activeFromPath(pathname)
  const isSuperAdmin = useIsSuperAdmin()

  // Datos del usuario realmente logueado (en modo mock/Storybook `auth` es null → defaults del header).
  const auth = useOptionalAuth()
  const signedIn = auth?.state.status === 'signed-in' ? auth.state : null
  const userName = signedIn
    ? (signedIn.user.displayName?.trim() || signedIn.user.email || undefined)
    : undefined
  const userRole = signedIn
    ? t(signedIn.isSuperAdmin ? 'shell.userMenu.roleSuperadmin' : 'shell.userMenu.roleAdmin')
    : undefined
  // El superadmin no tiene perfil de marketplace → sin accesos a perfil/ajustes.
  const showAccountLinks = signedIn ? !signedIn.isSuperAdmin : true

  const handleSignOut = useCallback(() => {
    if (process.env.NEXT_PUBLIC_BAZAAR_AUTH_MODE === 'firebase') {
      void firebaseSignOut(getFirebaseAuth()).finally(() => {
        window.location.assign('/')
      })
      return
    }

    window.sessionStorage.removeItem(MOCK_AUTH_STORAGE_KEY)
    window.location.assign('/login')
  }, [])

  return (
    <AdminShell
      sidebar={
        <Sidebar
          activeItem={activeItem}
          hiddenItems={isSuperAdmin ? undefined : ['admins']}
          onNavigate={(id) => {
            router.push(routes[id])
          }}
        />
      }
    >
      <DashboardHeader
        userName={userName}
        userRole={userRole}
        showAccountLinks={showAccountLinks}
        onProfileClick={() => router.push('/perfil')}
        onSettingsClick={() => router.push('/ajustes')}
        onLogoutClick={handleSignOut}
      />
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          px: { xs: 2, sm: 3 },
          pb: 3,
          width: '100%',
        }}
      >
        {children}
      </Box>
      <SessionTimeoutGuard onTimeout={handleSignOut} />
    </AdminShell>
  )
}
