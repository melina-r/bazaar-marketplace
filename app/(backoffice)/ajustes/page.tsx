import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const AjustesPageClient = dynamic(
  () => import('./AjustesPageClient').then((m) => m.AjustesPageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

export default function AjustesPage() {
  return <AjustesPageClient />
}
