/**
 * Normaliza respuestas heterogéneas del gateway de productos (array raíz o envelope con products/data/items).
 */

import type { AdminProductRow, ProductRowSecondaryAction, ProductRowStatus } from '@/app/components/table/product-table/ui/ProductRow'

export type ParsedProductsGateway = {
  rows: AdminProductRow[]
  total: number
  page: number
  pageSize: number
}

type JsonObject = Record<string, unknown>

function isJsonObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function firstNonEmptyString(record: JsonObject, keys: readonly string[]): string {
  for (const key of keys) {
    const v = record[key]
    if (typeof v === 'string' && v.trim() !== '') return v
  }
  return ''
}

function firstFiniteNumber(record: JsonObject, keys: readonly string[]): number | undefined {
  for (const key of keys) {
    const v = record[key]
    if (typeof v === 'number' && Number.isFinite(v)) return v
  }
  return undefined
}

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

function parseAdminProductRow(item: unknown): AdminProductRow | null {
  if (!isJsonObject(item)) return null

  const id = firstNonEmptyString(item, ['id', 'productId', 'product_id'])
  const name = firstNonEmptyString(item, ['name', 'title', 'productName', 'product_name'])
  if (id === '' || name === '') return null

  const statusRaw = firstNonEmptyString(item, ['status', 'state'])
  const status = statusRaw === '' ? 'active' : parseStatus(statusRaw)

  const secRaw = firstNonEmptyString(item, ['secondaryAction', 'secondary_action', 'action'])
  const secondaryAction = secRaw === '' ? undefined : parseSecondary(secRaw)

  const category = firstNonEmptyString(item, ['category', 'categoryName', 'category_name'])
  const sellerName = firstNonEmptyString(item, ['sellerName', 'seller_name', 'seller', 'vendorName'])
  const currency = firstNonEmptyString(item, ['currency', 'currencyCode']) || 'ARS'
  const imageUrl = firstNonEmptyString(item, ['imageUrl', 'image_url', 'thumbnail', 'photoUrl'])

  const priceCents =
    firstFiniteNumber(item, ['priceCents', 'price_cents']) ??
    (typeof item.price === 'number' ? Math.round(item.price * 100) : undefined)

  return {
    id,
    name,
    category: category === '' ? undefined : category,
    sellerName: sellerName === '' ? undefined : sellerName,
    priceCents,
    currency: currency === '' ? undefined : currency,
    status,
    secondaryAction,
    imageUrl: imageUrl === '' ? undefined : imageUrl,
  }
}

function mapToAdminRows(items: unknown[]): AdminProductRow[] {
  const rows: AdminProductRow[] = []
  for (const item of items) {
    const row = parseAdminProductRow(item)
    if (row !== null) rows.push(row)
  }
  return rows
}

const DEFAULT_PAGE_SIZE = 3

function parseRootArray(json: unknown[]): ParsedProductsGateway {
  const rows = mapToAdminRows(json)
  const total = rows.length
  const pageSize = Math.max(rows.length || 1, 1)
  return { rows, total, page: 1, pageSize }
}

function parseEnvelope(record: JsonObject): ParsedProductsGateway {
  const listCandidate = record.products ?? record.data ?? record.items
  const rows = Array.isArray(listCandidate) ? mapToAdminRows(listCandidate) : []

  const totalFromServer = firstFiniteNumber(record, ['total'])
  let total = totalFromServer ?? rows.length

  const pageFromServer = firstFiniteNumber(record, ['page'])
  const page = pageFromServer !== undefined ? Math.max(1, pageFromServer) : 1

  const pageSizeFromServer =
    firstFiniteNumber(record, ['pageSize']) ?? firstFiniteNumber(record, ['page_size'])
  const pageSize =
    pageSizeFromServer !== undefined ? Math.max(1, pageSizeFromServer) : DEFAULT_PAGE_SIZE

  if (total === 0) total = rows.length

  return { rows, total, page, pageSize }
}

export function parseProductsGatewayResponse(json: unknown): ParsedProductsGateway {
  if (Array.isArray(json)) return parseRootArray(json)
  if (isJsonObject(json)) return parseEnvelope(json)
  return { rows: [], total: 0, page: 1, pageSize: DEFAULT_PAGE_SIZE }
}
