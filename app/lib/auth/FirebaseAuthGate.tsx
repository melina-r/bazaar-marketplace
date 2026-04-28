'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'

import { RequireAdmin } from '@/app/lib/auth/require-admin'

export function FirebaseAuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  // `/login` debe poder renderizarse sin gate (evita doble-login y credenciales mock).
  if (pathname?.startsWith('/login')) return children

  return <RequireAdmin>{children}</RequireAdmin>
}
