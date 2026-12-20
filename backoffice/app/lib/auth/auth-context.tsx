'use client'

import { createContext, useContext } from 'react'

export type AuthUser = {
  uid: string
  email: string | null
  displayName?: string | null
}

export type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; user: AuthUser; isSuperAdmin: boolean }

export type AuthContextValue = {
  state: AuthState
  signInError: string | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  /**
   * Envía el correo de restablecimiento de contraseña.
   * Resuelve en éxito; lanza `Error` con un mensaje ya localizado en caso de fallo.
   */
  resetPassword: (email: string) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>.')
  }
  return ctx
}

/** Fuera de `<AuthProvider>` devuelve `null` (p. ej. mock auth o Storybook). */
export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext)
}

/**
 * `true` si el usuario actual puede acceder a las secciones de superadmin.
 *
 * Sin `<AuthProvider>` (modo mock / Storybook) se considera permitido para no
 * romper el desarrollo local ni las historias. En modo Firebase usa el flag real.
 */
export function useIsSuperAdmin(): boolean {
  const ctx = useContext(AuthContext)
  if (!ctx) return true
  return ctx.state.status === 'signed-in' && ctx.state.isSuperAdmin
}
