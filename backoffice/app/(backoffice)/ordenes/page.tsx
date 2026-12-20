import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const OrdenesPageClient = dynamic(
  () => import('./OrdenesPageClient').then((m) => m.OrdenesPageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

export default function OrdenesPage() {
  return <OrdenesPageClient />
}
