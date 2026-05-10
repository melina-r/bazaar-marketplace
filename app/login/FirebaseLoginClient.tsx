'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

import { Login, type LoginFormValues } from '@/app/components/Login'
import { useAuth } from '@/app/lib/auth/auth-context'

export function FirebaseLoginClient({ nextPath }: { nextPath: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const { signIn, signInError, state } = useAuth()

  const destination = nextPath.startsWith('/login') ? '/' : nextPath

  useEffect(() => {
    if (state.status !== 'signed-in') return
    if (!pathname?.startsWith('/login')) return
    router.replace(destination)
  }, [state.status, pathname, destination, router])

  const onSubmit = async ({ email, password }: LoginFormValues) => {
    await signIn(email, password)
  }

  return (
    <Login
      onSubmit={onSubmit}
      errorMessage={signInError}
      onGoogleClick={() => {
        // Placeholder explícito (no intentamos “login vacío”).
        // Si más adelante agregamos Google Sign-In, va acá.
      }}
    />
  )
}
