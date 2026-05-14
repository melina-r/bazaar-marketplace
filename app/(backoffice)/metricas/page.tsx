import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const MetricasPageClient = dynamic(
  () => import('./MetricasPageClient').then((m) => m.MetricasPageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

export default function MetricasPage() {
  return <MetricasPageClient />
}
