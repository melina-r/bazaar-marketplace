/**
 * Normaliza respuesta del gateway para perfiles de usuario admin.
 *
 * OpenAPI: `MultipleUserProfilesResponseDto` → `{ data, page, pageSize, count }`.
 *
 * Estado de bloqueo: el gateway emite `isBlocked: boolean` por perfil
 * (default `false`). En el dominio del frontend lo mapeamos al enum
 * `adminStatus: 'allowed' | 'blocked'`, que ya usa la UI/la mutación.
 */

import type { components } from '@/app/lib/gateway/openapi-types'
import type { BffPaginatedList } from '@/app/lib/gateway/bff-paginated-list'
import { optionalTrimmed } from '@/app/lib/gateway/optional-string'
import { z } from 'zod'

export type GatewayUserProfile = components['schemas']['UserProfileResponseDto']
export type GatewayAdminUserProfilesResponse = components['schemas']['MultipleUserProfilesResponseDto']

export type AdminUserAdminStatus = 'allowed' | 'blocked'

export type AdminUserProfileRow = {
  id: number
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

const gatewayUserProfileSchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string().optional(),
  firstName: z.string(),
  lastName: z.string(),
  imageUri: z.string(),
  dni: z.string(),
  location: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  // Default `false` en el OpenAPI; lo dejamos opcional para tolerar respuestas
  // viejas del gateway antes de que el campo esté garantizado.
  isBlocked: z.boolean().optional(),
})

type GatewayUserProfileParsed = z.infer<typeof gatewayUserProfileSchema>

const gatewayAdminUserProfilesResponseSchema = z.object({
  data: z.array(gatewayUserProfileSchema),
  count: z.number(),
  page: z.number().int().optional(),
  pageSize: z.number().int().optional(),
})

function mapGatewayUserProfileToRow(p: GatewayUserProfileParsed): AdminUserProfileRow {
  return {
    id: p.id,
    username: p.username.trim(),
    email: optionalTrimmed(p.email),
    firstName: p.firstName.trim(),
    lastName: p.lastName.trim(),
    imageUri: optionalTrimmed(p.imageUri),
    dni: p.dni.trim(),
    location: p.location.trim(),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    adminStatus: p.isBlocked === true ? 'blocked' : 'allowed',
  }
}

/**
 * Convierte el envelope del gateway a `BffPaginatedList`.
 * `page` / `pageSize` vienen del body cuando el gateway los envía; si no, se infieren.
 */
export function parseAdminUserProfilesGatewayResponse(json: unknown): AdminUserProfilesPage {
  const parsed = gatewayAdminUserProfilesResponseSchema.safeParse(json)
  if (!parsed.success) return { rows: [], total: 0, page: 1, pageSize: 1 }

  const { data, count, page: bodyPage, pageSize: bodyPageSize } = parsed.data
  const rows = data.map(mapGatewayUserProfileToRow)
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
