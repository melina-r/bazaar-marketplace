import { LoginClient } from '@/app/login/LoginClient'

export default function LoginPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const raw = searchParams.next
  const nextCandidate = Array.isArray(raw) ? raw[0] : raw
  const nextPath = typeof nextCandidate === 'string' && nextCandidate.startsWith('/') ? nextCandidate : '/'

  return <LoginClient nextPath={nextPath} />
}

