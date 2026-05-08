import { z } from 'zod'

import type { components } from '@/app/lib/gateway/openapi-types'

export type CreateAdminUserRequest = components['schemas']['CreateAdminUserRequestDto']
export type CreateAdminUserResponse = components['schemas']['CreateAdminUserResponseDto']

/** POST `/api/admin/users` (gateway): asigna rol admin a un Firebase UID existente. */
export const createAdminUserRequestSchema: z.ZodType<CreateAdminUserRequest> = z.object({
  uid: z.string().min(1),
})

export const createAdminUserResponseSchema: z.ZodType<CreateAdminUserResponse> = z.object({
  uid: z.string().min(1),
})

