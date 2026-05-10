'use client'

import type { ReactNode } from 'react'

import { SessionLoadingSplash } from '@/app/components/auth/SessionLoadingSplash'
import { Login } from '@/app/components/Login'

import { useAuth } from './auth-context'

export type RequireAdminProps = {
  children: ReactNode
}

/**
 * Compuerta de acceso al panel: monta `children` cuando hay sesión Firebase activa
 * y muestra el formulario de login en otro caso.
 */
export function RequireAdmin({ children }: RequireAdminProps) {
  const { state, signInError, signIn } = useAuth()

  if (state.status === 'loading') {
    return <SessionLoadingSplash variant="fullscreen" />
  }

  if (state.status === 'signed-out') {
    return (
      <Login
        errorMessage={signInError}
        onSubmit={({ email, password }) => signIn(email, password)}
      />
    )
  }

  return <>{children}</>
}
