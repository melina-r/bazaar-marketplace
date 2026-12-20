import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const ProductosPageClient = dynamic(
  () => import('./ProductosPageClient').then((m) => m.ProductosPageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

export default function ProductosPage() {
  return <ProductosPageClient />
}
