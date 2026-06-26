'use client'

import { useEffect } from 'react'

import { useRouter } from 'next/navigation'

import { RequireNonSuperAdmin } from '@/app/lib/auth/require-non-superadmin'

export function AjustesPageClient() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/perfil')
  }, [router])

  return (
    <RequireNonSuperAdmin>
      {null}
    </RequireNonSuperAdmin>
  )
}
