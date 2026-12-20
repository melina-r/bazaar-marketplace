'use client'

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { SessionLoadingSplash } from '@/app/components/auth/SessionLoadingSplash'
import { useIsSuperAdmin, useOptionalAuth } from '@/app/lib/auth/auth-context'

export type RequireSuperAdminProps = {
  children: ReactNode
  /** Ruta a la que se redirige si el usuario no es superadmin. */
  redirectTo?: string
}

/**
 * Compuerta de acceso a secciones solo-superadmin. Si el usuario autenticado no es
 * superadmin, redirige (no renderiza el contenido). En modo mock / Storybook (sin
 * `AuthProvider`) deja pasar para no romper el desarrollo local.
 */
export function RequireSuperAdmin({ children, redirectTo = '/' }: RequireSuperAdminProps) {
  const auth = useOptionalAuth()
  const allowed = useIsSuperAdmin()
  const router = useRouter()

  const loading = auth?.state.status === 'loading'

  useEffect(() => {
    if (!loading && !allowed) {
      router.replace(redirectTo)
    }
  }, [loading, allowed, router, redirectTo])

  if (loading) return <SessionLoadingSplash variant="fullscreen" />
  if (!allowed) return null

  return <>{children}</>
}
