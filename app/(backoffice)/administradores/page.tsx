import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const AdministradoresPageClient = dynamic(
  () => import('./AdministradoresPageClient').then((m) => m.AdministradoresPageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

export default function AdministradoresPage() {
  return <AdministradoresPageClient />
}
