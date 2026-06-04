'use client'

import { ForgotPasswordView } from '@/app/components/auth/ForgotPasswordView'
import { useAuth } from '@/app/lib/auth/auth-context'

export function FirebaseForgotPasswordClient({ initialEmail }: { initialEmail?: string }) {
  const { resetPassword } = useAuth()
  return <ForgotPasswordView onSubmit={resetPassword} initialEmail={initialEmail} />
}
