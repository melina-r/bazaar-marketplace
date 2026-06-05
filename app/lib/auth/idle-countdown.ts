/**
 * Formatea el tiempo restante (en ms) de la cuenta regresiva de expiración de sesión
 * como `m:ss` (p. ej. `1:00`, `0:09`). Nunca devuelve valores negativos.
 */
export function formatIdleCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/** Porcentaje (0–100) de tiempo restante; útil para una barra de progreso. */
export function idleCountdownProgress(remainingMs: number, totalMs: number): number {
  if (totalMs <= 0) return 0
  const ratio = remainingMs / totalMs
  return Math.min(100, Math.max(0, ratio * 100))
}
