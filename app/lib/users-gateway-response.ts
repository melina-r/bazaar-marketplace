/**
 * Normaliza respuestas heterogéneas del gateway de usuarios (array raíz o envelope con users/data/items).
 */

export type AdminUserRow = {
  id: string
  email: string
  fullName: string
  /** Subtítulo bajo el nombre (ej. Curador Nivel 3). */
  subtitle: string
  /** ISO 8601 o fecha parseable por `Date`. */
  registeredAt: string
  blocked: boolean
  /** Opcional: foto de perfil. */
  avatarUrl?: string
}

export type ParsedUsersGateway = {
  rows: AdminUserRow[]
  total: number
  page: number
  pageSize: number
}

type JsonObject = Record<string, unknown>

function isJsonObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Primer string no vacío entre varias claves posibles (camelCase / snake_case). */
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

function readRegisteredAt(record: JsonObject): string {
  const asString = firstNonEmptyString(record, [
    'registeredAt',
    'registered_at',
    'createdAt',
    'created_at',
    'joinedAt',
  ])
  if (asString !== '') return asString

  const asMillis = firstFiniteNumber(record, ['createdAt', 'registered_at', 'registeredAt'])
  if (asMillis !== undefined) return new Date(asMillis).toISOString()
  return ''
}

function parseAdminUserRow(item: unknown): AdminUserRow | null {
  if (!isJsonObject(item)) return null

  const id = firstNonEmptyString(item, ['id', 'userId', 'user_id'])
  const email = firstNonEmptyString(item, ['email'])
  if (id === '' || email === '') return null

  const fullName = firstNonEmptyString(item, ['fullName', 'full_name', 'name', 'displayName', 'display_name'])
  const role = firstNonEmptyString(item, ['role'])
  const subtitle =
    firstNonEmptyString(item, ['subtitle', 'title', 'jobTitle', 'job_title', 'levelLabel', 'role_detail']) ||
    role ||
    '—'

  const avatarUrl = firstNonEmptyString(item, ['avatarUrl', 'avatar_url', 'photoUrl', 'photo_url', 'image'])

  return {
    id,
    email,
    fullName: fullName || email,
    subtitle,
    registeredAt: readRegisteredAt(item),
    blocked: Boolean(item.blocked ?? item.is_blocked ?? item.disabled),
    avatarUrl: avatarUrl === '' ? undefined : avatarUrl,
  }
}

function mapToAdminRows(items: unknown[]): AdminUserRow[] {
  const rows: AdminUserRow[] = []
  for (const item of items) {
    const row = parseAdminUserRow(item)
    if (row !== null) rows.push(row)
  }
  return rows
}

const DEFAULT_PAGE_SIZE = 4

function parseRootArray(json: unknown[]): ParsedUsersGateway {
  const rows = mapToAdminRows(json)
  const total = rows.length
  const pageSize = Math.max(rows.length || 1, 1)
  return { rows, total, page: 1, pageSize }
}

function parseEnvelope(record: JsonObject): ParsedUsersGateway {
  const listCandidate = record.users ?? record.data ?? record.items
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

/**
 * Respuesta del gateway: array plano u objeto con `users` / `data` / `items` + paginación.
 */
export function parseUsersGatewayResponse(json: unknown): ParsedUsersGateway {
  if (Array.isArray(json)) return parseRootArray(json)
  if (isJsonObject(json)) return parseEnvelope(json)
  return { rows: [], total: 0, page: 1, pageSize: DEFAULT_PAGE_SIZE }
}

/** @deprecated Usar `parseUsersGatewayResponse`; se mantiene para MSW/tests que solo necesitan filas. */
export function parseUsersPayload(json: unknown): AdminUserRow[] {
  return parseUsersGatewayResponse(json).rows
}
