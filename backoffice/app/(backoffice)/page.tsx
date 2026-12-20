import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const DashboardPageContent = dynamic(
  () => import('./DashboardPageContent').then((m) => m.DashboardPageContent),
  { loading: () => <BackofficeRouteLoading /> },
)

export default function DashboardPage() {
  return <DashboardPageContent />
}
