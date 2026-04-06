import { useEffect, useState } from 'react'

type HealthPayload = { status: string }

/**
 * Ejemplo mínimo para probar MSW en Storybook: mismo patrón que usarán
 * pantallas que llamen al API Gateway (ajustá el path al contrato real).
 */
export function HealthCheck() {
  const [data, setData] = useState<HealthPayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/gateway/health')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<HealthPayload>
      })
      .then(setData)
      .catch((e: Error) => setError(e.message))
  }, [])

  if (error) {
    return (
      <p className="text-red-600 dark:text-red-400" role="alert">
        Error: {error}
      </p>
    )
  }
  if (!data) {
    return <p className="text-neutral-600 dark:text-neutral-400">Cargando…</p>
  }
  return <p>Estado del gateway: {data.status}</p>
}
