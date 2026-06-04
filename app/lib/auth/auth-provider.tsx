'use client'

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from '@firebase/auth'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import type { TranslationKey } from '@/app/i18n/messages/types'
import { useTranslations } from '@/app/i18n/use-translations'
import { bffFetch, setUnauthorizedHandler } from '@/app/lib/api/fetch'
import { getFirebaseAuth } from '@/app/lib/firebase/client'
import { isSuperAdminClaims } from '@/app/lib/auth/superadmin'

import { AuthContext, type AuthContextValue, type AuthState } from './auth-context'

const ADMIN_AUTHENTICATE_PATH = '/api/admin/authenticate'

type Translate = (key: TranslationKey) => string

function mapFirebaseError(err: unknown, t: Translate): string {
  const e = err as { code?: string; message?: string } | null
  const code = (e?.code ?? '').toLowerCase()
  const msg = (e?.message ?? '').toUpperCase()

  if (code === 'auth/operation-not-allowed' || msg.includes('OPERATION_NOT_ALLOWED')) {
    return t('auth.errors.emailPasswordNotEnabled')
  }

  if (
    code === 'auth/invalid-api-key' ||
    msg.includes('API_KEY_NOT_VALID') ||
    msg.includes('INVALID API_KEY')
  ) {
    return t('auth.errors.invalidApiKey')
  }

  if (code === 'auth/app-not-authorized' || msg.includes('APP_NOT_AUTHORIZED')) {
    return t('auth.errors.appNotAuthorized')
  }

  if (code === 'auth/configuration-not-found' || msg.includes('CONFIGURATION_NOT_FOUND')) {
    return t('auth.errors.configurationNotFound')
  }

  if (code === 'auth/user-disabled' || msg.includes('USER_DISABLED')) {
    return t('auth.errors.userDisabled')
  }

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return t('auth.errors.invalidCredentials')
    case 'auth/too-many-requests':
      return t('auth.errors.tooManyRequests')
    case 'auth/network-request-failed':
      return t('auth.errors.networkFailed')
    default:
      return t('auth.errors.signInFailed')
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslations()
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
        // Leemos los custom claims del token para saber si es superadmin (solo UX;
        // el gateway igualmente valida en cada endpoint "superadmin only").
        const tokenResult = await user.getIdTokenResult().catch(() => null)
        if (cancelled) return
        const isSuperAdmin = isSuperAdminClaims(tokenResult?.claims)

        setSignInError(null)
        setState({
          status: 'signed-in',
          user: { uid: user.uid, email: user.email, displayName: user.displayName },
          isSuperAdmin,
        })
        return
      }

      if (res?.status === 401) {
        setSignInError(t('auth.errors.sessionValidationFailed'))
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      if (res?.status === 403) {
        setSignInError(t('auth.errors.notAdmin'))
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      if (!res) {
        setSignInError(t('auth.errors.verificationServerUnreachable'))
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      setSignInError(t('auth.errors.accessVerificationFailed'))
      void firebaseSignOut(auth)
      setState({ status: 'signed-out' })
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [adminAuthenticateUrl, t])

  useEffect(() => {
    setUnauthorizedHandler((reason) => {
      setSignInError(
        reason === 'forbidden' ? t('auth.errors.forbiddenAction') : t('auth.errors.sessionExpired'),
      )
      void firebaseSignOut(getFirebaseAuth())
    })
    return () => setUnauthorizedHandler(null)
  }, [t])

  const signIn = useCallback(
    async (email: string, password: string) => {
      setSignInError(null)
      setState({ status: 'loading' })
      try {
        const normalizedEmail = email.trim()
        await signInWithEmailAndPassword(getFirebaseAuth(), normalizedEmail, password)
      } catch (err) {
        const mapped = mapFirebaseError(err, t)
        setSignInError(mapped)
        setState({ status: 'signed-out' })
      }
    },
    [t],
  )

  const signOut = useCallback(async () => {
    await firebaseSignOut(getFirebaseAuth())
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ state, signInError, signIn, signOut }),
    [state, signInError, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
