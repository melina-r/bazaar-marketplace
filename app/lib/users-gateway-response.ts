/**
 * Normaliza respuestas del gateway de usuarios (array raíz u envelope `{ users, total, … }`).
 *
 * Contrato de fila: un solo nombre por campo (`id`, `fullName`, `registeredAt`, …). Si el gateway
 * cambia nombres, se ajusta acá (no se mantienen aliases paralelos).
 */

import {
  type BffPaginatedList,
  parseBffPaginatedList,
} from '@/app/lib/gateway/bff-paginated-list'
import { optionalTrimmed } from '@/app/lib/gateway/optional-string'
import { z } from 'zod'

export type AdminUserRow = {
  id: string
  email: string
  fullName: string
  /** Subtítulo bajo el nombre (ej. Curador Nivel 3). */
  subtitle: string
  /** ISO 8601 o fecha parseable por `Date`; vacío si no vino. */
  registeredAt: string
  blocked: boolean
  /** Opcional: foto de perfil. */
  avatarUrl?: string
}

/** Listado de usuarios admin tal como lo consume el directorio (tabla + totales). */
export type AdminUserListPage = BffPaginatedList<AdminUserRow>

const USERS_LIST_DEFAULT_PAGE_SIZE = 4

/** `registeredAt`: string (cualquier formato no vacío tal cual) o epoch en ms. */
function registeredAtFromField(value: string | number | undefined): string {
  if (value === undefined) return ''
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString()
  if (typeof value === 'string') {
    const t = value.trim()
    return t === '' ? '' : t
  }
  return ''
}

const gatewayUserRowRawSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  fullName: z.string().optional(),
  subtitle: z.string().optional(),
  registeredAt: z.union([z.string(), z.number()]).optional(),
  blocked: z.boolean().optional(),
  avatarUrl: z.string().optional(),
})

const gatewayUserRowSchema = gatewayUserRowRawSchema.transform((raw): AdminUserRow => {
  const email = raw.email.trim()
  return {
    id: raw.id.trim(),
    email,
    fullName: optionalTrimmed(raw.fullName) ?? email,
    subtitle: optionalTrimmed(raw.subtitle) ?? '—',
    registeredAt: registeredAtFromField(raw.registeredAt),
    blocked: raw.blocked ?? false,
    avatarUrl: optionalTrimmed(raw.avatarUrl),
  }
})

function parseAdminUserRow(item: unknown): AdminUserRow | null {
  const parsed = gatewayUserRowSchema.safeParse(item)
  if (!parsed.success) return null
  return parsed.data
}

/**
 * Respuesta del gateway: array plano u objeto con `users` / `data` / `items` + paginación.
 */
export function parseUsersGatewayResponse(json: unknown): AdminUserListPage {
  return parseBffPaginatedList(json, {
    listPropertyKey: 'users',
    defaultPageSize: USERS_LIST_DEFAULT_PAGE_SIZE,
    parseRow: parseAdminUserRow,
  })
}

/** Solo filas útiles (MSW/tests que no montan envelope completo). */
export function parseUsersPayload(json: unknown): AdminUserRow[] {
  return parseUsersGatewayResponse(json).rows
}
