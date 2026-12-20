import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const UsuariosPageClient = dynamic(
  () => import('./UsuariosPageClient').then((m) => m.UsuariosPageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

export default function UsuariosPage() {
  return <UsuariosPageClient />
}
