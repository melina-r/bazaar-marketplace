import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const ProductoDetallePageClient = dynamic(
  () => import('./ProductoDetallePageClient').then((m) => m.ProductoDetallePageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

/**
 * Detalle de producto.
 * Convención Next (App Router): segmento dinámico `productos/[id]`.
 * Los datos se piden en el cliente con `bffFetch` (Bearer Firebase); el RSC no recibe ese header.
 */
export default async function ProductoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return <ProductoDetallePageClient productId={id} />
}
