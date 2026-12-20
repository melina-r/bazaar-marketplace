import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const PerfilPageClient = dynamic(
  () => import('./PerfilPageClient').then((m) => m.PerfilPageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

export default function PerfilPage() {
  return <PerfilPageClient />
}
