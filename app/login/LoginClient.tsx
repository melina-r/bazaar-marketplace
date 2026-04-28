'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { Login, type LoginFormValues } from '@/app/components/Login'

const MOCK_AUTH_STORAGE_KEY = 'bazaar-admin:mock-auth'
const MOCK_EMAIL = 'admin@bazaar.com.ar'
const MOCK_PASSWORD = 'bazaar1234'

export function LoginClient({ nextPath }: { nextPath: string }) {
  const router = useRouter()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onSubmit = async ({ email, password }: LoginFormValues) => {
    setErrorMessage(null)
    if (email !== MOCK_EMAIL || password !== MOCK_PASSWORD) {
      setErrorMessage('Correo o contraseña incorrectos. Probá de nuevo.')
      return
    }

    window.sessionStorage.setItem(MOCK_AUTH_STORAGE_KEY, '1')
    router.replace(nextPath)
  }

  return (
    <Login
      onSubmit={onSubmit}
      errorMessage={errorMessage}
      onGoogleClick={() => setErrorMessage('Google: no implementado en mock.')}
    />
  )
}

