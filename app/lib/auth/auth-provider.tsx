'use client'

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from '@firebase/auth'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { bffFetch, setUnauthorizedHandler } from '@/app/lib/api/fetch'
import { getFirebaseAuth } from '@/app/lib/firebase/client'

import { AuthContext, type AuthContextValue, type AuthState } from './auth-context'

const ADMIN_AUTHENTICATE_PATH = '/api/admin/authenticate'

function mapFirebaseError(err: unknown): string {
  const e = err as { code?: string; message?: string } | null
  const code = (e?.code ?? '').toLowerCase()
  const msg = (e?.message ?? '').toUpperCase()

  if (code === 'auth/operation-not-allowed' || msg.includes('OPERATION_NOT_ALLOWED')) {
    return 'En Firebase Console: Authentication → Sign-in method → habilitá “Correo/contraseña” (Email/Password).'
  }

  if (
    code === 'auth/invalid-api-key' ||
    msg.includes('API_KEY_NOT_VALID') ||
    msg.includes('INVALID API_KEY')
  ) {
    return 'La API key no es válida: revisá NEXT_PUBLIC_FIREBASE_API_KEY (mismo proyecto que el resto de NEXT_PUBLIC_FIREBASE_*).'
  }

  if (code === 'auth/app-not-authorized' || msg.includes('APP_NOT_AUTHORIZED')) {
    return 'Dominio no autorizado: en Firebase → Authentication → Settings → Authorized domains agregá “localhost”. En Google Cloud, revisá restricciones de la API key (referrers) para http://localhost:3000/*.'
  }

  if (code === 'auth/configuration-not-found' || msg.includes('CONFIGURATION_NOT_FOUND')) {
    return 'Configuración de Firebase incorrecta: authDomain / projectId no coinciden con el proyecto (revisá .env.local).'
  }

  if (code === 'auth/user-disabled' || msg.includes('USER_DISABLED')) {
    return 'Esta cuenta está deshabilitada en Firebase.'
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos, o el usuario no existe en este proyecto.'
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

  /** Siempre mismo origen que Next: evita que `NEXT_PUBLIC_API_URL` apunte por error al gateway. */
  const adminAuthenticateUrl = useMemo(() => ADMIN_AUTHENTICATE_PATH, [])

  useEffect(() => {
    const auth = getFirebaseAuth()
    let cancelled = false
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ status: 'signed-out' })
        return
      }
      setState({ status: 'loading' })

      const res = await bffFetch(
        adminAuthenticateUrl,
        { cache: 'no-store' },
        { skipUnauthorizedHandler: true },
      ).catch(() => null)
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

      if (res?.status === 401) {
        setSignInError('No pudimos validar tu sesión. Probá de nuevo.')
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      if (res?.status === 403) {
        setSignInError('Tu cuenta no tiene permisos de administrador.')
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      if (!res) {
        setSignInError('No pudimos conectar con el servidor de verificación.')
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      setSignInError('No pudimos verificar tu acceso. Probá de nuevo.')
      void firebaseSignOut(auth)
      setState({ status: 'signed-out' })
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
      const normalizedEmail = email.trim()
      await signInWithEmailAndPassword(getFirebaseAuth(), normalizedEmail, password)
    } catch (err) {
      const mapped = mapFirebaseError(err)
      setSignInError(mapped)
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
