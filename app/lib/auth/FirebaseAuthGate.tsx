'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'

import { RequireAdmin } from '@/app/lib/auth/require-admin'

export function FirebaseAuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  // Rutas públicas (sin gate): login y recuperación de contraseña.
  if (pathname?.startsWith('/login') || pathname?.startsWith('/forgot-password')) return children

  return <RequireAdmin>{children}</RequireAdmin>
}
