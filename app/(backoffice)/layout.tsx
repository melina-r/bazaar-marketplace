'use client'

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

import { BackofficeShell } from '@/app/components/BackofficeShell'

const MOCK_AUTH_STORAGE_KEY = 'bazaar-admin:mock-auth'

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    // En modo Firebase, la compuerta de acceso la maneja `<RequireAdmin />` en `app/layout.tsx`.
    if (process.env.NEXT_PUBLIC_BAZAAR_AUTH_MODE === 'firebase') return

    const authed = window.sessionStorage.getItem(MOCK_AUTH_STORAGE_KEY) === '1'
    if (authed) return
    const next = pathname && pathname.startsWith('/') ? pathname : '/'
    router.replace(`/login?next=${encodeURIComponent(next)}`)
  }, [pathname, router])

  return <BackofficeShell>{children}</BackofficeShell>
}
