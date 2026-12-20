'use client'

import { SessionTimeoutDialog } from '@/app/components/auth/SessionTimeoutDialog'
import { useIdleTimeout } from '@/app/lib/auth/use-idle-timeout'

/** Inactividad por defecto antes del aviso: 10 minutos. */
export const DEFAULT_IDLE_MS = 10 * 60 * 1000
/** Duración por defecto de la cuenta regresiva del aviso: 60 segundos. */
export const DEFAULT_WARNING_MS = 60 * 1000

export type SessionTimeoutGuardProps = {
  /** Solo activo con sesión iniciada. */
  enabled?: boolean
  idleMs?: number
  warningMs?: number
  /** Cierre de sesión efectivo (lo provee el shell). */
  onTimeout: () => void
}

/**
 * Conecta `useIdleTimeout` con `SessionTimeoutDialog`: muestra el aviso con cuenta
 * regresiva al detectar inactividad y deja que el usuario continúe o cierre sesión.
 */
export function SessionTimeoutGuard({
  enabled = true,
  idleMs = DEFAULT_IDLE_MS,
  warningMs = DEFAULT_WARNING_MS,
  onTimeout,
}: SessionTimeoutGuardProps) {
  const { warning, remainingMs, stayActive } = useIdleTimeout({
    idleMs,
    warningMs,
    enabled,
    onTimeout,
  })

  return (
    <SessionTimeoutDialog
      open={warning}
      remainingMs={remainingMs}
      totalMs={warningMs}
      onStay={stayActive}
      onSignOut={onTimeout}
    />
  )
}
