'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/** Eventos del DOM que se consideran "actividad" del usuario. */
const ACTIVITY_EVENTS = [
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
  'wheel',
] as const

export type UseIdleTimeoutOptions = {
  /** Inactividad (ms) antes de mostrar el aviso. */
  idleMs: number
  /** Duración (ms) de la cuenta regresiva del aviso antes de cerrar sesión. */
  warningMs: number
  /** Si `false`, no se registran listeners ni timers (p. ej. usuario no autenticado). */
  enabled?: boolean
  /** Se invoca cuando la cuenta regresiva llega a 0 sin que el usuario continúe. */
  onTimeout: () => void
}

export type UseIdleTimeoutResult = {
  /** `true` mientras se muestra el aviso de expiración. */
  warning: boolean
  /** Tiempo restante (ms) de la cuenta regresiva. */
  remainingMs: number
  /** El usuario decide seguir en sesión: cierra el aviso y reinicia el conteo de inactividad. */
  stayActive: () => void
}

const COUNTDOWN_TICK_MS = 250

/**
 * Detecta inactividad del usuario (sin mouse/teclado/scroll). Tras `idleMs` muestra un
 * aviso con cuenta regresiva de `warningMs`; si expira sin interacción explícita, llama
 * a `onTimeout`. Durante el aviso la actividad NO lo cancela: el usuario debe decidir
 * (`stayActive`) o se cierra la sesión.
 */
export function useIdleTimeout({
  idleMs,
  warningMs,
  enabled = true,
  onTimeout,
}: UseIdleTimeoutOptions): UseIdleTimeoutResult {
  const [warning, setWarning] = useState(false)
  const [remainingMs, setRemainingMs] = useState(warningMs)

  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const deadlineRef = useRef(0)
  // Ref espejo para que los listeners no dependan del estado (evita re-registrar en cada cambio).
  const warningRef = useRef(false)
  const onTimeoutRef = useRef(onTimeout)
  useEffect(() => {
    onTimeoutRef.current = onTimeout
  }, [onTimeout])

  const setWarningSynced = useCallback((value: boolean) => {
    warningRef.current = value
    setWarning(value)
  }, [])

  const clearTimers = useCallback(() => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current)
      idleTimerRef.current = null
    }
    if (countdownRef.current) {
      clearInterval(countdownRef.current)
      countdownRef.current = null
    }
  }, [])

  const startCountdown = useCallback(() => {
    if (countdownRef.current) clearInterval(countdownRef.current)
    deadlineRef.current = Date.now() + warningMs
    setRemainingMs(warningMs)
    setWarningSynced(true)
    countdownRef.current = setInterval(() => {
      const left = deadlineRef.current - Date.now()
      if (left <= 0) {
        clearTimers()
        setWarningSynced(false)
        onTimeoutRef.current()
        return
      }
      setRemainingMs(left)
    }, COUNTDOWN_TICK_MS)
  }, [warningMs, clearTimers, setWarningSynced])

  const startIdleTimer = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
    idleTimerRef.current = setTimeout(startCountdown, idleMs)
  }, [idleMs, startCountdown])

  const stayActive = useCallback(() => {
    clearTimers()
    setWarningSynced(false)
    setRemainingMs(warningMs)
    startIdleTimer()
  }, [clearTimers, setWarningSynced, warningMs, startIdleTimer])

  useEffect(() => {
    if (!enabled) {
      clearTimers()
      // Solo ref (no setState en el cuerpo del efecto); el aviso se resetea por callback.
      warningRef.current = false
      return
    }

    const handleActivity = () => {
      // Durante el aviso ignoramos la actividad: la decisión debe ser explícita.
      if (warningRef.current) return
      startIdleTimer()
    }

    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, handleActivity, { passive: true }),
    )
    startIdleTimer()

    return () => {
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, handleActivity))
      clearTimers()
    }
  }, [enabled, startIdleTimer, clearTimers])

  return { warning, remainingMs, stayActive }
}
