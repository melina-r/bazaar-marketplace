'use client'

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from '@firebase/auth'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { apiFetch, setUnauthorizedHandler } from '@/app/lib/api/fetch'
import { getFirebaseAuth } from '@/app/lib/firebase/client'

import { AuthContext, type AuthContextValue, type AuthState } from './auth-context'

const ADMIN_AUTHENTICATE_PATH = '/api/admin/authenticate'

function mapFirebaseError(err: unknown): string {
  const code = (err as { code?: string } | null)?.code
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos. Probá de nuevo.'
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Esperá unos minutos.'
    case 'auth/network-request-failed':
      return 'No pudimos conectarnos. Revisá tu conexión.'
    default:
      return 'No pudimos iniciar sesión. Probá de nuevo.'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  const [signInError, setSignInError] = useState<string | null>(null)

  const adminAuthenticateUrl = useMemo(() => {
    const rawBase = process.env.NEXT_PUBLIC_API_URL?.trim() ?? ''
    const base = rawBase.replace(/\/$/, '')
    const path = ADMIN_AUTHENTICATE_PATH.startsWith('/') ? ADMIN_AUTHENTICATE_PATH : `/${ADMIN_AUTHENTICATE_PATH}`
    return `${base}${path}`
  }, [])

  useEffect(() => {
    const auth = getFirebaseAuth()
    let cancelled = false
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ status: 'signed-out' })
        return
      }
      setState({ status: 'loading' })

      const res = await apiFetch(adminAuthenticateUrl).catch(() => null)
      if (cancelled) return

      // `res.ok` cubre 2xx estándar; el BFF normaliza 204 del gateway a 200 + JSON.
      const ok = Boolean(res && res.ok)
      if (ok) {
        setSignInError(null)
        setState({
          status: 'signed-in',
          user: { uid: user.uid, email: user.email, displayName: user.displayName },
        })
        return
      }

      // 401/403 ya disparó el handler global. Otros casos los manejamos acá.
      if (!res || (res.status !== 401 && res.status !== 403)) {
        setSignInError('No pudimos verificar tu acceso. Probá de nuevo.')
        void firebaseSignOut(auth)
      }
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [adminAuthenticateUrl])

  useEffect(() => {
    setUnauthorizedHandler((reason) => {
      setSignInError(
        reason === 'forbidden'
          ? 'Tu cuenta no tiene permisos para esta acción.'
          : 'Tu sesión expiró. Volvé a entrar.',
      )
      void firebaseSignOut(getFirebaseAuth())
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    setSignInError(null)
    setState({ status: 'loading' })
    try {
      await signInWithEmailAndPassword(getFirebaseAuth(), email, password)
    } catch (err) {
      setSignInError(mapFirebaseError(err))
      setState({ status: 'signed-out' })
    }
  }, [])

  const signOut = useCallback(async () => {
    await firebaseSignOut(getFirebaseAuth())
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ state, signInError, signIn, signOut }),
    [state, signInError, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
