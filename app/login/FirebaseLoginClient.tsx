'use client'

import { useRouter } from 'next/navigation'

import { Login, type LoginFormValues } from '@/app/components/Login'
import { useAuth } from '@/app/lib/auth/auth-context'

export function FirebaseLoginClient({ nextPath }: { nextPath: string }) {
  const router = useRouter()
  const { signIn, signInError } = useAuth()

  const onSubmit = async ({ email, password }: LoginFormValues) => {
    await signIn(email, password)
    router.replace(nextPath)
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
