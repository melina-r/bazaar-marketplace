import { ProductoDetallePageClient } from '@/app/(backoffice)/productos/[id]/ProductoDetallePageClient'

/**
 * Detalle de producto.
 * Convención Next (App Router): segmento dinámico `productos/[id]`.
 * Los datos se piden en el cliente con `bffFetch` (Bearer Firebase); el RSC no recibe ese header.
 */
export default async function ProductoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return <ProductoDetallePageClient productId={id} />
}

