'use client'

import { bffFetch } from '@/app/lib/api/fetch'
import { bffUserProfileUpdatePath } from '@/app/lib/query/bff-paths'
import {
  parseAdminUserProfileDetailResponse,
  type AdminUserProfileRow,
} from '@/app/lib/user-profiles-gateway-response'

/**
 * Campos editables del perfil (`PUT /api/user-profiles/{id}`, multipart).
 * `email` se envía pero es de solo lectura en la UI; `imageFile` es la nueva imagen opcional.
 */
export type UpdateMyProfilePayload = {
  username: string
  email: string
  firstName: string
  lastName: string
  dni: string
  location: string
  /** URL actual de la imagen (se reenvía cuando no se sube una nueva). */
  imageUri?: string
  /** Nueva imagen de perfil seleccionada (opcional). */
  imageFile?: File | null
}

export async function updateMyProfile(
  userProfileId: number | string,
  payload: UpdateMyProfilePayload,
): Promise<AdminUserProfileRow> {
  const form = new FormData()
  form.set('username', payload.username.trim())
  form.set('email', payload.email.trim())
  form.set('firstName', payload.firstName.trim())
  form.set('lastName', payload.lastName.trim())
  form.set('dni', payload.dni.trim())
  form.set('location', payload.location.trim())
  if (payload.imageUri) form.set('imageUri', payload.imageUri)
  if (payload.imageFile) form.set('file', payload.imageFile)

  // Sin `Content-Type` manual: el navegador setea `multipart/form-data` con su boundary.
  const res = await bffFetch(bffUserProfileUpdatePath(userProfileId), {
    method: 'PUT',
    body: form,
  })
  if (!res.ok) {
    let detail = `HTTP ${res.status}`
    try {
      const err = (await res.json()) as { detail?: string; message?: string; title?: string }
      detail = err.detail?.trim() || err.message?.trim() || err.title?.trim() || detail
    } catch {
      /* cuerpo no JSON */
    }
    throw new Error(detail)
  }

  const json: unknown = await res.json().catch(() => null)
  const updated = parseAdminUserProfileDetailResponse(json)
  if (!updated) throw new Error('PROFILE_PARSE_FAILED')
  return updated
}
