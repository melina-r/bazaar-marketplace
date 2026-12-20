import { bffFetch } from '@/app/lib/api/fetch'
import { createAdminUserResponseSchema } from '@/app/lib/gateway/admin-users-dto'
import { BFF_ADMIN_USERS_LIST } from '@/app/lib/query/bff-paths'

export type CreateAdminUserErrorKind = 'not-found' | 'unknown'

/** Error tipado para distinguir el 404 (UID inexistente) del resto. */
export class CreateAdminUserError extends Error {
  readonly kind: CreateAdminUserErrorKind

  constructor(kind: CreateAdminUserErrorKind, message?: string) {
    super(message ?? kind)
    this.name = 'CreateAdminUserError'
    this.kind = kind
  }
}

/**
 * Asigna el rol admin a un Firebase UID existente (`POST /api/admin/users`, solo superadmin).
 * Lanza `CreateAdminUserError('not-found')` cuando el gateway responde 404.
 */
export async function createAdminUser(uid: string): Promise<{ uid: string }> {
  const trimmed = uid.trim()
  const res = await bffFetch(BFF_ADMIN_USERS_LIST, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ uid: trimmed }),
  })

  if (res.status === 404) {
    throw new CreateAdminUserError('not-found')
  }
  if (!res.ok) {
    throw new CreateAdminUserError('unknown', `HTTP ${res.status}`)
  }

  const json: unknown = await res.json().catch(() => null)
  const parsed = createAdminUserResponseSchema.safeParse(json)
  return parsed.success ? parsed.data : { uid: trimmed }
}
