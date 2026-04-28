import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'

/** Fixture compartido: listado admin de productos (envelope simple). */
export const adminProductsListFixture: {
  products: AdminProductRow[]
  total: number
  page: number
  pageSize: number
} = {
  products: [
    {
      id: 'p1',
      name: 'Reloj Cerámico Minimal',
      category: 'Accesorios',
      sellerName: 'Luna Design',
      priceCents: 1250000,
      currency: 'ARS',
      status: 'active',
      secondaryAction: 'disable',
    },
    {
      id: 'p2',
      name: 'Bolso Cuero Orgánico',
      category: 'Moda',
      sellerName: 'Santi Art',
      priceCents: 4500000,
      currency: 'ARS',
      status: 'disabled_by_admin',
      secondaryAction: 'approve',
    },
    {
      id: 'p3',
      name: 'Escultura “Viento”',
      category: 'Arte',
      sellerName: 'Gero Galería',
      priceCents: 11000000,
      currency: 'ARS',
      status: 'disabled_by_seller',
      secondaryAction: 'disable',
    },
  ],
  total: 142,
  page: 1,
  pageSize: 3,
}
