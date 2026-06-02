'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { Login, type LoginFormValues } from '@/app/components/Login'
import { useTranslations } from '@/app/i18n/use-translations'

const MOCK_AUTH_STORAGE_KEY = 'bazaar-admin:mock-auth'
const MOCK_EMAIL = 'admin@bazaar.com.ar'
const MOCK_PASSWORD = 'bazaar1234'

export function LoginClient({ nextPath }: { nextPath: string }) {
  const router = useRouter()
  const { t } = useTranslations()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onSubmit = async ({ email, password }: LoginFormValues) => {
    setErrorMessage(null)
    if (email !== MOCK_EMAIL || password !== MOCK_PASSWORD) {
      setErrorMessage(t('auth.mock.invalidCredentials'))
      return
    }

    window.sessionStorage.setItem(MOCK_AUTH_STORAGE_KEY, '1')
    router.replace(nextPath)
  }

  return (
    <Login
      onSubmit={onSubmit}
      errorMessage={errorMessage}
      onGoogleClick={() => setErrorMessage(t('auth.mock.googleNotImplemented'))}
    />
  )
}
