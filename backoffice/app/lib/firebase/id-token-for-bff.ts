'use client'

import { getFirebaseAuth } from '@/app/lib/firebase/client'

/**
 * Token de Firebase para el header `Authorization` del BFF Next.
 * Si no hay SDK configurado o no hay usuario, devuelve `null` (el BFF puede responder con fixture).
 */
export async function getFirebaseIdTokenForBff(): Promise<string | null> {
  try {
    const user = getFirebaseAuth().currentUser
    return user ? await user.getIdToken() : null
  } catch {
    return null
  }
}
