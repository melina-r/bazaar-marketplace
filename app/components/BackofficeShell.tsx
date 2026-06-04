'use client'

import Box from '@mui/material/Box'
import { usePathname, useRouter } from 'next/navigation'

import { signOut as firebaseSignOut } from '@firebase/auth'

import { AdminShell } from '@/app/components/AdminShell'
import { DashboardHeader } from '@/app/components/DashboardHeader'
import { Sidebar, type SidebarNavId } from '@/app/components/Sidebar'
import { useIsSuperAdmin } from '@/app/lib/auth/auth-context'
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
  const activeItem = activeFromPath(pathname)
  const isSuperAdmin = useIsSuperAdmin()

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
        onLogoutClick={() => {
          if (process.env.NEXT_PUBLIC_BAZAAR_AUTH_MODE === 'firebase') {
            void firebaseSignOut(getFirebaseAuth()).finally(() => {
              window.location.assign('/')
            })
            return
          }

          window.sessionStorage.removeItem(MOCK_AUTH_STORAGE_KEY)
          window.location.assign('/login')
        }}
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
    </AdminShell>
  )
}
