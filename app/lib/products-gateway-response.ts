/**
 * Normaliza respuestas del gateway de productos (array raíz u envelope `{ products, total, … }`).
 *
 * Validación en runtime con [Zod](https://zod.dev/) — patrón habitual en proyectos Next/TypeScript
 * para JSON externo: esquema declarativo en lugar de `typeof` manuales en cada campo.
 */

import type { AdminProductRow, ProductRowSecondaryAction, ProductRowStatus } from '@/app/components/table/product-table/ui/ProductRow'
import {
  type BffPaginatedList,
  parseBffPaginatedList,
} from '@/app/lib/gateway/bff-paginated-list'
import { optionalTrimmed } from '@/app/lib/gateway/optional-string'
import { z } from 'zod'

/** Listado de productos admin tal como lo consume el directorio (tabla + totales). */
export type AdminProductListPage = BffPaginatedList<AdminProductRow>

const STATUS_ALIASES: Record<string, ProductRowStatus> = {
  active: 'active',
  disabled_by_admin: 'disabled_by_admin',
  disabled_by_seller: 'disabled_by_seller',
  paused: 'disabled_by_seller',
  out_of_stock: 'disabled_by_seller',
}

function parseStatus(raw: string): ProductRowStatus {
  const k = raw.trim().toLowerCase().replace(/\s+/g, '_')
  return STATUS_ALIASES[k] ?? 'active'
}

function parseSecondary(raw: string): ProductRowSecondaryAction | undefined {
  const k = raw.trim().toLowerCase()
  if (k === 'approve' || k === 'enable') return 'approve'
  if (k === 'disable' || k === 'reject') return 'disable'
  return undefined
}

/** Contrato provisional del ítem en JSON (ajustar cuando el gateway quede fijo). */
const gatewayProductRowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  status: z.string().optional(),
  secondaryAction: z.string().optional(),
  category: z.string().optional(),
  sellerName: z.string().optional(),
  currency: z.string().optional(),
  imageUrl: z.string().optional(),
  priceCents: z.number().optional(),
})

type GatewayProductRowRaw = z.infer<typeof gatewayProductRowSchema>

function gatewayRawToAdminRow(raw: GatewayProductRowRaw): AdminProductRow {
  return {
    id: raw.id.trim(),
    name: raw.name.trim(),
    status: raw.status ? parseStatus(raw.status) : 'active',
    secondaryAction: raw.secondaryAction ? parseSecondary(raw.secondaryAction) : undefined,
    category: optionalTrimmed(raw.category),
    sellerName: optionalTrimmed(raw.sellerName),
    currency: optionalTrimmed(raw.currency),
    imageUrl: optionalTrimmed(raw.imageUrl),
    priceCents: raw.priceCents,
  }
}

function parseAdminProductRow(item: unknown): AdminProductRow | null {
  const parsed = gatewayProductRowSchema.safeParse(item)
  if (!parsed.success) return null
  return gatewayRawToAdminRow(parsed.data)
}

const PRODUCTS_LIST_DEFAULT_PAGE_SIZE = 3

export function parseProductsGatewayResponse(json: unknown): AdminProductListPage {
  return parseBffPaginatedList(json, {
    listPropertyKey: 'products',
    defaultPageSize: PRODUCTS_LIST_DEFAULT_PAGE_SIZE,
    parseRow: parseAdminProductRow,
  })
}
