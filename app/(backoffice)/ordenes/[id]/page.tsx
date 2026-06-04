import dynamic from 'next/dynamic'

import { BackofficeRouteLoading } from '@/app/(backoffice)/BackofficeRouteLoading'

const OrdenDetallePageClient = dynamic(
  () => import('./OrdenDetallePageClient').then((m) => m.OrdenDetallePageClient),
  { loading: () => <BackofficeRouteLoading /> },
)

/**
 * Detalle de orden.
 * Convención Next (App Router): segmento dinámico `ordenes/[id]`.
 * Los datos se piden en el cliente con `bffFetch` (Bearer Firebase); el RSC no recibe ese header.
 */
export default async function OrdenDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return <OrdenDetallePageClient orderId={id} />
}
