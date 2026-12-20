import { bffFetch } from '@/app/lib/api/fetch'
import {
  bffAdminUserProfileActivatePath,
  bffAdminUserProfileBlockPath,
} from '@/app/lib/query/bff-paths'

import type { AdminUserAdminStatus } from '@/app/lib/user-profiles-gateway-response'

type ErrorPayload = { message?: string; detail?: string; title?: string }

function pickErrorMessage(json: unknown, fallback: string): string {
  if (!json || typeof json !== 'object') return fallback
  const j = json as ErrorPayload
  if (typeof j.detail === 'string' && j.detail.trim()) return j.detail
  if (typeof j.message === 'string' && j.message.trim()) return j.message
  if (typeof j.title === 'string' && j.title.trim()) return j.title
  return fallback
}

async function postAdminUserProfileModeration(path: string, fallbackError: string): Promise<void> {
  const res = await bffFetch(path, { method: 'POST' })
  if (res.ok) return

  let message = `${fallbackError} (HTTP ${res.status}).`
  try {
    const text = await res.text()
    if (text) {
      try {
        message = pickErrorMessage(JSON.parse(text), message)
      } catch {
        if (text.trim()) message = text.trim()
      }
    }
  } catch {
    /* sin body útil */
  }
  throw new Error(message)
}

/** Bloquea administrativamente un perfil (`POST /api/admin/user-profiles/{id}/block`). */
export async function blockAdminUserProfile(userProfileId: number | string, userId: string): Promise<void> {
  await postAdminUserProfileModeration(
    bffAdminUserProfileBlockPath(userProfileId, userId),
    'No se pudo bloquear el usuario',
  )
}

/** Activa (desbloquea) administrativamente un perfil (`POST .../activate`). */
export async function activateAdminUserProfile(userProfileId: number | string, userId: string): Promise<void> {
  await postAdminUserProfileModeration(
    bffAdminUserProfileActivatePath(userProfileId, userId),
    'No se pudo activar el usuario',
  )
}

/** Ruta para el `adminStatus` objetivo elegido en el modal. */
export async function setAdminUserProfileAdminStatus(
  userProfileId: number | string,
  userId: string,
  target: AdminUserAdminStatus,
): Promise<void> {
  if (target === 'blocked') {
    await blockAdminUserProfile(userProfileId, userId)
    return
  }
  await activateAdminUserProfile(userProfileId, userId)
}
