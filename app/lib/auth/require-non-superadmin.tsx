'use client'

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { SessionLoadingSplash } from '@/app/components/auth/SessionLoadingSplash'
import { useOptionalAuth } from '@/app/lib/auth/auth-context'

export type RequireNonSuperAdminProps = {
  children: ReactNode
  /** Ruta a la que se redirige si el usuario es superadmin. */
  redirectTo?: string
}

/**
 * Compuerta para secciones que requieren un perfil de marketplace (p. ej. `My profile`).
 * El superadmin es una cuenta de Firebase sin perfil de usuario → se lo redirige.
 * En modo mock / Storybook (sin `AuthProvider`) deja pasar para no romper el desarrollo local.
 */
export function RequireNonSuperAdmin({ children, redirectTo = '/' }: RequireNonSuperAdminProps) {
  const auth = useOptionalAuth()
  const router = useRouter()

  const loading = auth?.state.status === 'loading'
  const isSuperAdmin = auth?.state.status === 'signed-in' ? auth.state.isSuperAdmin : false
  const allowed = !isSuperAdmin

  useEffect(() => {
    if (!loading && !allowed) {
      router.replace(redirectTo)
    }
  }, [loading, allowed, router, redirectTo])

  if (loading) return <SessionLoadingSplash variant="fullscreen" />
  if (!allowed) return null

  return <>{children}</>
}
