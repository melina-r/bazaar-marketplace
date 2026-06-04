import { FirebaseForgotPasswordClient } from '@/app/forgot-password/FirebaseForgotPasswordClient'
import { MockForgotPasswordClient } from '@/app/forgot-password/MockForgotPasswordClient'

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const raw = sp.email
  const emailCandidate = Array.isArray(raw) ? raw[0] : raw
  const initialEmail = typeof emailCandidate === 'string' ? emailCandidate : undefined

  const authMode = (process.env.NEXT_PUBLIC_BAZAAR_AUTH_MODE ?? 'mock').trim()
  return authMode === 'firebase' ? (
    <FirebaseForgotPasswordClient initialEmail={initialEmail} />
  ) : (
    <MockForgotPasswordClient initialEmail={initialEmail} />
  )
}
