'use client'

import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from '@firebase/auth'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import type { TranslationKey } from '@/app/i18n/messages/types'
import { useTranslations } from '@/app/i18n/use-translations'
import { bffFetch, setUnauthorizedHandler } from '@/app/lib/api/fetch'
import { getFirebaseAuth } from '@/app/lib/firebase/client'
import { authError, authLog, authWarn } from '@/app/lib/auth/auth-debug'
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

  if (code === 'auth/invalid-email' || msg.includes('INVALID_EMAIL')) {
    return t('auth.errors.invalidEmail')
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
      authLog('onAuthStateChanged', { hasUser: Boolean(user), uid: user?.uid, email: user?.email })
      if (!user) {
        setState({ status: 'signed-out' })
        return
      }
      setState({ status: 'loading' })

      // Forzamos refresh del ID token para incorporar cambios recientes de rol (custom claims):
      // p. ej. un usuario recién promovido a admin. Sin esto, el token cacheado (hasta ~1h) no
      // trae el claim nuevo y el gateway responde 403 aunque el rol ya esté asignado.
      const tokenResult = await user.getIdTokenResult(true).catch((err) => {
        authError('getIdTokenResult(true) failed', err, { uid: user.uid })
        return null
      })
      if (cancelled) return
      authLog('token refreshed', {
        uid: user.uid,
        claimKeys: Object.keys(tokenResult?.claims ?? {}),
        claims: tokenResult?.claims ?? {},
        tokenPresent: Boolean(tokenResult?.token),
      })

      authLog('authenticate → request', { url: adminAuthenticateUrl })
      const res = await bffFetch(
        adminAuthenticateUrl,
        { cache: 'no-store' },
        { skipUnauthorizedHandler: true },
      ).catch((err) => {
        authError('authenticate fetch threw', err)
        return null
      })
      if (cancelled) return
      authLog('authenticate ← response', { status: res?.status ?? 'no-response', ok: Boolean(res?.ok) })

      // `res.ok` cubre 2xx estándar; el BFF normaliza 204 del gateway a 200 + JSON.
      const ok = Boolean(res && res.ok)
      if (ok) {
        // Custom claims (ya refrescados arriba) para saber si es superadmin (solo UX;
        // el gateway igualmente valida en cada endpoint "superadmin only").
        const isSuperAdmin = isSuperAdminClaims(tokenResult?.claims)
        authLog('signed-in', { uid: user.uid, isSuperAdmin })

        setSignInError(null)
        setState({
          status: 'signed-in',
          user: { uid: user.uid, email: user.email, displayName: user.displayName },
          isSuperAdmin,
        })
        return
      }

      if (res?.status === 401) {
        authWarn('rejected: 401 (sesión inválida)', { uid: user.uid })
        setSignInError(t('auth.errors.sessionValidationFailed'))
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      if (res?.status === 403) {
        authWarn('rejected: 403 (sin rol admin/superadmin)', {
          uid: user.uid,
          claimKeys: Object.keys(tokenResult?.claims ?? {}),
        })
        setSignInError(t('auth.errors.notAdmin'))
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      if (!res) {
        authError('verificación inalcanzable (sin respuesta del BFF)', null, { uid: user.uid })
        setSignInError(t('auth.errors.verificationServerUnreachable'))
        void firebaseSignOut(auth)
        setState({ status: 'signed-out' })
        return
      }

      authWarn('rechazo inesperado', { uid: user.uid, status: res.status })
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
      authWarn('unauthorizedHandler (cerrando sesión)', { reason })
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
      const normalizedEmail = email.trim()
      authLog('signIn → intento', { email: normalizedEmail })
      try {
        await signInWithEmailAndPassword(getFirebaseAuth(), normalizedEmail, password)
        authLog('signIn ✓ (Firebase OK; espera onAuthStateChanged)', { email: normalizedEmail })
      } catch (err) {
        authError('signIn ✗ (Firebase rechazó)', err, { email: normalizedEmail })
        const mapped = mapFirebaseError(err, t)
        setSignInError(mapped)
        setState({ status: 'signed-out' })
      }
    },
    [t],
  )

  const signOut = useCallback(async () => {
    authLog('signOut')
    await firebaseSignOut(getFirebaseAuth())
  }, [])

  const resetPassword = useCallback(
    async (email: string) => {
      const normalizedEmail = email.trim()
      authLog('resetPassword → intento', { email: normalizedEmail })
      try {
        await sendPasswordResetEmail(getFirebaseAuth(), normalizedEmail)
        authLog('resetPassword ✓ (correo enviado)', { email: normalizedEmail })
      } catch (err) {
        const code = ((err as { code?: string } | null)?.code ?? '').toLowerCase()
        // No revelamos si la cuenta existe (evita enumeración de usuarios): tratamos
        // "user-not-found" como éxito y mostramos el mismo mensaje neutro.
        if (code === 'auth/user-not-found') {
          authWarn('resetPassword: cuenta inexistente (respuesta neutra)', { email: normalizedEmail })
          return
        }
        authError('resetPassword ✗', err, { email: normalizedEmail })
        throw new Error(mapFirebaseError(err, t))
      }
    },
    [t],
  )

  const value = useMemo<AuthContextValue>(
    () => ({ state, signInError, signIn, signOut, resetPassword }),
    [state, signInError, signIn, signOut, resetPassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
