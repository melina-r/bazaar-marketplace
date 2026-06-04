'use client'

/**
 * Logger de diagnóstico del flujo de autenticación (solo desarrollo).
 *
 * Importante: esto corre en el **navegador** (cliente). Los mensajes aparecen en la
 * consola de DevTools, NO en la terminal del server de Next. Prefijo `[auth]` para filtrar.
 */
const ENABLED = process.env.NODE_ENV === 'development'

export function authLog(event: string, data?: Record<string, unknown>): void {
  if (!ENABLED) return
  if (data) console.info(`[auth] ${event}`, data)
  else console.info(`[auth] ${event}`)
}

export function authWarn(event: string, data?: Record<string, unknown>): void {
  if (!ENABLED) return
  console.warn(`[auth] ${event}`, data ?? {})
}

export function authError(event: string, err: unknown, data?: Record<string, unknown>): void {
  if (!ENABLED) return
  const e = err as { code?: string; message?: string } | null
  console.error(`[auth] ${event}`, { code: e?.code, message: e?.message, ...(data ?? {}) })
}
