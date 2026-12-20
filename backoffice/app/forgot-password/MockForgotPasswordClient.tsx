'use client'

import { ForgotPasswordView } from '@/app/components/auth/ForgotPasswordView'

export function MockForgotPasswordClient({ initialEmail }: { initialEmail?: string }) {
  return (
    <ForgotPasswordView
      initialEmail={initialEmail}
      onSubmit={async () => {
        // Modo demo: sin backend Firebase. Simulamos el envío para ejercitar la UX.
        await new Promise((resolve) => setTimeout(resolve, 400))
      }}
    />
  )
}
