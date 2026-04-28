'use client'

import Box from '@mui/material/Box'
import { usePathname, useRouter } from 'next/navigation'

import { AdminShell } from '@/app/components/AdminShell'
import { DashboardHeader } from '@/app/components/DashboardHeader'
import { Sidebar, type SidebarNavId } from '@/app/components/Sidebar'

function activeFromPath(pathname: string | null): SidebarNavId {
  if (!pathname) return 'dashboard'
  if (pathname.startsWith('/usuarios')) return 'users'
  if (pathname.startsWith('/productos')) return 'products'
  if (pathname.startsWith('/ordenes')) return 'orders'
  if (pathname.startsWith('/metricas')) return 'metrics'
  return 'dashboard'
}

const routes: Record<SidebarNavId, string> = {
  dashboard: '/',
  users: '/usuarios',
  products: '/productos',
  orders: '/ordenes',
  metrics: '/metricas',
}

export function BackofficeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const activeItem = activeFromPath(pathname)

  return (
    <AdminShell
      sidebar={
        <Sidebar
          activeItem={activeItem}
          onNavigate={(id) => {
            router.push(routes[id])
          }}
        />
      }
    >
      <DashboardHeader />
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
