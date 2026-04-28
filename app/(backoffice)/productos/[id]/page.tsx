import { ProductoDetallePageClient } from '@/app/(backoffice)/productos/[id]/ProductoDetallePageClient'
import { getAdminProductDetailDraft } from '@/app/lib/admin-product-detail'

/**
 * Detalle de producto.
 * Convención Next (App Router): segmento dinámico `productos/[id]`.
 */
export default async function ProductoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const draft = await getAdminProductDetailDraft(id)

  return <ProductoDetallePageClient initialDraft={draft} />
}

