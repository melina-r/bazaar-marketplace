/**
 * Normaliza respuesta del gateway para perfiles de usuario admin.
 *
 * OpenAPI: `MultipleUserProfilesResponseDto` → `{ data, page, pageSize, count }`.
 */

import type { components } from '@/app/lib/gateway/openapi-types'
import type { BffPaginatedList } from '@/app/lib/gateway/bff-paginated-list'
import { optionalTrimmed } from '@/app/lib/gateway/optional-string'
import { z } from 'zod'

export type GatewayUserProfile = components['schemas']['UserProfileResponseDto']
export type GatewayAdminUserProfilesResponse = components['schemas']['MultipleUserProfilesResponseDto']

export type AdminUserProfileRow = {
  id: number
  username: string
  firstName: string
  lastName: string
  imageUri?: string
  dni: string
  location: string
  createdAt: string
  updatedAt: string
}

export type AdminUserProfilesPage = BffPaginatedList<AdminUserProfileRow>

const gatewayUserProfileSchema: z.ZodType<GatewayUserProfile> = z.object({
  id: z.number(),
  username: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  imageUri: z.string(),
  dni: z.string(),
  location: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const gatewayAdminUserProfilesResponseSchema = z.object({
  data: z.array(gatewayUserProfileSchema),
  count: z.number(),
  page: z.number().int().optional(),
  pageSize: z.number().int().optional(),
})

function mapGatewayUserProfileToRow(p: GatewayUserProfile): AdminUserProfileRow {
  return {
    id: p.id,
    username: p.username.trim(),
    firstName: p.firstName.trim(),
    lastName: p.lastName.trim(),
    imageUri: optionalTrimmed(p.imageUri),
    dni: p.dni.trim(),
    location: p.location.trim(),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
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
