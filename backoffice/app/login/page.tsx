import { FirebaseLoginClient } from '@/app/login/FirebaseLoginClient'
import { LoginClient } from '@/app/login/LoginClient'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const raw = sp.next
  const nextCandidate = Array.isArray(raw) ? raw[0] : raw
  const nextPath = typeof nextCandidate === 'string' && nextCandidate.startsWith('/') ? nextCandidate : '/'

  const authMode = (process.env.NEXT_PUBLIC_BAZAAR_AUTH_MODE ?? 'mock').trim()
  return authMode === 'firebase' ? <FirebaseLoginClient nextPath={nextPath} /> : <LoginClient nextPath={nextPath} />
}
