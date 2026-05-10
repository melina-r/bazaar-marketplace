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
  | { status: 'signed-in'; user: AuthUser }

export type AuthContextValue = {
  state: AuthState
  signInError: string | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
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
