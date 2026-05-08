/**
 * Normaliza respuesta del gateway para perfiles de usuario admin.
 *
 * OpenAPI: `MultipleUserProfilesResponseDto` → `{ data: UserProfileResponseDto[], count: number }`.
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

const gatewayAdminUserProfilesResponseSchema: z.ZodType<GatewayAdminUserProfilesResponse> = z.object({
  data: z.array(gatewayUserProfileSchema),
  count: z.number(),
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
 * Convierte `{ data, count }` a `BffPaginatedList` para reusar el estado de tabla.
 * Nota: el gateway hoy no devuelve `page/pageSize` en el body; se infiere `page=1` y `pageSize=data.length`.
 */
export function parseAdminUserProfilesGatewayResponse(json: unknown): AdminUserProfilesPage {
  const parsed = gatewayAdminUserProfilesResponseSchema.safeParse(json)
  if (!parsed.success) return { rows: [], total: 0, page: 1, pageSize: 1 }

  const rows = parsed.data.data.map(mapGatewayUserProfileToRow)
  const total = parsed.data.count
  const pageSize = Math.max(rows.length || 1, 1)
  return { rows, total, page: 1, pageSize }
}

