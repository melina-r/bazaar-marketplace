import type { AdminProductRow } from '@/app/components/table/product-table/ui/ProductRow'
import type { components } from '@/app/lib/gateway/openapi-types'
import {
  applySellerProfilesToProductRows,
  buildSellerProfileMap,
} from '@/app/lib/products/product-seller-profiles'
import { parseProductsGatewayResponse } from '@/app/lib/products-gateway-response'
import { adminUserProfilesListFixture } from '@/app/lib/fixtures/admin-user-profiles-list'
import { parseAdminUserProfilesGatewayResponse } from '@/app/lib/user-profiles-gateway-response'

type AdminProductDto = components['schemas']['AdminProductResponseDto']
type PaginationDto = components['schemas']['PaginationResponseDto']
type FixtureBody = components['schemas']['MultipleAdminProductsResponseDto']

const pagination = (partial: Partial<PaginationDto> & Pick<PaginationDto, 'page' | 'pageSize' | 'total'>): PaginationDto => {
  const { page, pageSize, total } = partial
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
  return {
    page,
    pageSize,
    total,
    totalPages,
    hasMore: page < totalPages,
  }
}

const sampleProducts: AdminProductDto[] = [
  {
    id: 1001,
    sellerId: '101',
    category: 'fashion',
    title: 'Reloj Cerámico Minimal',
    description: 'Reloj con caja de cerámica y correa intercambiable.',
    imageUris: ['https://picsum.photos/seed/prod-a/400/400'],
    unitPrice: 12500,
    stock: 12,
    status: 'active',
    adminStatus: 'allowed',
    createdAt: '2025-01-10T12:00:00.000Z',
    updatedAt: '2025-02-01T15:30:00.000Z',
  },
  {
    id: 1002,
    sellerId: '102',
    category: 'fashion',
    title: 'Bolso Cuero Orgánico',
    description: 'Bolso de cuero curtido vegetal, hecho a mano.',
    imageUris: ['https://picsum.photos/seed/prod-b/400/400'],
    unitPrice: 45000,
    stock: 3,
    status: 'active',
    adminStatus: 'blocked',
    createdAt: '2025-01-11T10:00:00.000Z',
    updatedAt: '2025-02-02T09:00:00.000Z',
  },
  {
    id: 1003,
    sellerId: '103',
    category: 'home',
    title: 'Escultura “Viento”',
    description: 'Pieza única en resina y madera recuperada.',
    imageUris: ['https://picsum.photos/seed/prod-c/400/400'],
    unitPrice: 110000,
    stock: 25,
    status: 'paused',
    adminStatus: 'allowed',
    createdAt: '2025-01-12T08:00:00.000Z',
    updatedAt: '2025-02-03T11:20:00.000Z',
  },
  {
    id: 1004,
    sellerId: '103',
    category: 'books',
    title: 'Novela sin ejemplares',
    description: 'Edición agotada temporalmente.',
    imageUris: ['https://picsum.photos/seed/prod-d/400/400'],
    unitPrice: 2300,
    stock: 0,
    status: 'active',
    adminStatus: 'allowed',
    createdAt: '2025-01-13T08:00:00.000Z',
    updatedAt: '2025-02-04T11:20:00.000Z',
  },
]

/** Fixture compartido: listado admin de productos (misma forma que el gateway OpenAPI). */
export const adminProductsListFixture: FixtureBody = {
  data: sampleProducts,
  pagination: pagination({ page: 1, pageSize: 5, total: 142 }),
}

const sellerProfilesById = buildSellerProfileMap(
  parseAdminUserProfilesGatewayResponse(adminUserProfilesListFixture).rows,
)

/** Filas de tabla = resultado de `parseProductsGatewayResponse` (misma fuente que remoto/MSW). */
export const adminProductsDirectoryRows: AdminProductRow[] = applySellerProfilesToProductRows(
  parseProductsGatewayResponse(adminProductsListFixture).rows,
  sellerProfilesById,
)
