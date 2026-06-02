/**
 * Normaliza respuesta del gateway para perfiles de usuario admin.
 *
 * OpenAPI: `MultipleUserProfilesResponseDto` → `{ data, page, pageSize, count }`.
 * Cada ítem puede ser `PublicUserProfileResponseDto` o `FullDataUserProfileResponseDto`.
 *
 * Filtros de listado (query): `page`, `pageSize`, `name`, `email` (ver `ProfilesController_adminGetUserProfiles`).
 *
 * Estado de bloqueo: en `FullDataUserProfileResponseDto` viene `isBlocked`; lo mapeamos a
 * `adminStatus: 'allowed' | 'blocked'` para la UI. En vista pública no hay dato de bloqueo → `allowed`.
 */

import type { components } from '@/app/lib/gateway/openapi-types'
import type { BffPaginatedList } from '@/app/lib/gateway/bff-paginated-list'
import { optionalTrimmed } from '@/app/lib/gateway/optional-string'
import { z } from 'zod'

export type GatewayAdminListProfileItem =
  | components['schemas']['PublicUserProfileResponseDto']
  | components['schemas']['FullDataUserProfileResponseDto']

export type GatewayAdminUserProfilesResponse = components['schemas']['MultipleUserProfilesResponseDto']

export type AdminUserAdminStatus = 'allowed' | 'blocked'

export type AdminUserProfileRow = {
  id: number
  userId: string;
  username: string
  email?: string
  firstName: string
  lastName: string
  imageUri?: string
  dni: string
  location: string
  createdAt: string
  updatedAt: string
  adminStatus: AdminUserAdminStatus
}

export type AdminUserProfilesPage = BffPaginatedList<AdminUserProfileRow>

const fullDataListItemSchema = z.object({
  id: z.number(),
  userId: z.string().optional(),
  username: z.string(),
  email: z.string().optional(),
  firstName: z.string(),
  lastName: z.string(),
  imageUri: z.string().optional(),
  dni: z.string().optional(),
  location: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  isBlocked: z.boolean().optional(),
})

const publicListItemSchema = z.object({
  id: z.number(),
  username: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  imageUri: z.string(),
  since: z.string(),
})

const gatewayListItemSchema = z.union([fullDataListItemSchema, publicListItemSchema])

const gatewayAdminUserProfilesResponseSchema = z.object({
  data: z.array(gatewayListItemSchema),
  count: z.number(),
  page: z.number().int().optional(),
  pageSize: z.number().int().optional(),
})

function mapFullDataToRow(p: z.infer<typeof fullDataListItemSchema>): AdminUserProfileRow {
  return {
    id: p.id,
    username: p.username.trim(),
    email: optionalTrimmed(p.email),
    firstName: p.firstName.trim(),
    lastName: p.lastName.trim(),
    imageUri: optionalTrimmed(p.imageUri),
    dni: optionalTrimmed(p.dni) ?? '—',
    location: optionalTrimmed(p.location) ?? '',
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    adminStatus: p.isBlocked === true ? 'blocked' : 'allowed',
    userId: optionalTrimmed(p.userId) ?? '',
  }
}

function mapPublicToRow(p: z.infer<typeof publicListItemSchema>): AdminUserProfileRow {
  return {
    id: p.id,
    username: p.username.trim(),
    email: undefined,
    firstName: p.firstName.trim(),
    lastName: p.lastName.trim(),
    imageUri: optionalTrimmed(p.imageUri),
    dni: '—',
    location: '',
    createdAt: p.since,
    updatedAt: p.since,
    adminStatus: 'allowed',
    userId: '',
  }
}

function mapListItemToRow(item: z.infer<typeof gatewayListItemSchema>): AdminUserProfileRow {
  if ('since' in item) return mapPublicToRow(item)
  return mapFullDataToRow(item)
}

const singleUserProfileEnvelopeSchema = z.object({
  data: gatewayListItemSchema,
})

/** Detalle de perfil (`SingleUserProfileResponseDto`). */
export function parseAdminUserProfileDetailResponse(json: unknown): AdminUserProfileRow | null {
  const parsed = singleUserProfileEnvelopeSchema.safeParse(json)
  if (!parsed.success) return null
  return mapListItemToRow(parsed.data.data)
}

/**
 * Convierte el envelope del gateway a `BffPaginatedList`.
 * `page` / `pageSize` vienen del body cuando el gateway los envía; si no, se infieren.
 */
export function parseAdminUserProfilesGatewayResponse(json: unknown): AdminUserProfilesPage {
  const parsed = gatewayAdminUserProfilesResponseSchema.safeParse(json)
  if (!parsed.success) return { rows: [], total: 0, page: 1, pageSize: 1 }

  const { data, count, page: bodyPage, pageSize: bodyPageSize } = parsed.data
  const rows = data.map(mapListItemToRow)
  const page = bodyPage !== undefined ? Math.max(1, bodyPage) : 1
  const pageSize =
    bodyPageSize !== undefined ? Math.max(1, bodyPageSize) : Math.max(rows.length || 1, 1)

  return {
    rows,
    total: Math.max(0, count),
    page,
    pageSize,
  }
}
