import { bffFetch } from '@/app/lib/api/fetch'
import { bffAdminSellerActivatePath, bffAdminSellerBlockPath } from '@/app/lib/query/bff-paths'

type ErrorPayload = { message?: string; detail?: string; title?: string }

function pickErrorMessage(json: unknown, fallback: string): string {
  if (!json || typeof json !== 'object') return fallback
  const j = json as ErrorPayload
  if (typeof j.detail === 'string' && j.detail.trim()) return j.detail
  if (typeof j.message === 'string' && j.message.trim()) return j.message
  if (typeof j.title === 'string' && j.title.trim()) return j.title
  return fallback
}

async function postSellerModeration(path: string, fallbackError: string): Promise<void> {
  const res = await bffFetch(path, { method: 'POST' })
  if (res.ok || res.status === 204) return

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

export async function blockAdminSeller(sellerId: string): Promise<void> {
  await postSellerModeration(bffAdminSellerBlockPath(sellerId), 'No se pudo bloquear al vendedor')
}

export async function activateAdminSeller(sellerId: string): Promise<void> {
  await postSellerModeration(bffAdminSellerActivatePath(sellerId), 'No se pudo activar al vendedor')
}

export async function setAdminSellerAdminStatus(sellerId: string, target: 'allowed' | 'blocked'): Promise<void> {
  if (target === 'blocked') {
    await blockAdminSeller(sellerId)
    return
  }
  await activateAdminSeller(sellerId)
}
