import type { MicroserviceStatusCardProps } from '@/app/components/dashboard/MicroserviceStatusCard'

/** Región / despliegue en cada fila del bloque Microservicios (placeholder compartido). */
export const MICROSERVICES_REGION_CAPTION = 'sa-east-1'

export type MicroserviceProbeSummary = { ok: boolean; latencyMs: number }

export type GatewayMicroserviceProbes = {
  gateway: MicroserviceProbeSummary
  products: MicroserviceProbeSummary
  profiles: MicroserviceProbeSummary
  carts: MicroserviceProbeSummary
  wishlists: MicroserviceProbeSummary
}

function sparkFromLatency(latencyMs: number): number[] {
  const base = Number.isFinite(latencyMs) ? Math.min(1, Math.max(0.08, latencyMs / 380)) : 0.28
  return Array.from({ length: 6 }, (_, i) => Math.min(0.96, base * (0.72 + i * 0.045)))
}

function rowFromProbe(
  base: Omit<MicroserviceStatusCardProps, 'spark' | 'uptimeLabel' | 'health' | 'latencyMs' | 'region'>,
  probe: MicroserviceProbeSummary,
): MicroserviceStatusCardProps {
  return {
    ...base,
    region: MICROSERVICES_REGION_CAPTION,
    latencyMs: probe.latencyMs,
    health: probe.ok ? 'ok' : 'degraded',
    uptimeLabel: probe.ok ? 'readyz OK' : 'sin respuesta',
    spark: sparkFromLatency(probe.latencyMs),
  }
}

/** Construye la fila del dashboard a partir de un único probe (una query por microservicio). */
export function microserviceCardFromProbe(
  meta: Pick<MicroserviceStatusCardProps, 'kind' | 'name'>,
  probe: MicroserviceProbeSummary,
): MicroserviceStatusCardProps {
  return rowFromProbe(meta, probe)
}

/** Resultado de los `fetch` al BFF (`/api/gateway/health` + `readyz` por servicio). */
export function mapProbesToMicroserviceItems(probes: GatewayMicroserviceProbes): MicroserviceStatusCardProps[] {
  return [
    rowFromProbe({ kind: 'gateway', name: 'API Gateway' }, probes.gateway),
    rowFromProbe({ kind: 'catalog', name: 'Catálogo (productos)' }, probes.products),
    rowFromProbe({ kind: 'profiles', name: 'Perfiles' }, probes.profiles),
    rowFromProbe({ kind: 'carts', name: 'Carritos' }, probes.carts),
    rowFromProbe({ kind: 'wishlist', name: 'Wishlist' }, probes.wishlists),
  ]
}

/** Datos decorativos si falla la red o modo sin gateway útil (primera pintura / Storybook). */
export function getDecorativeMicroserviceItems(): MicroserviceStatusCardProps[] {
  return [
    {
      kind: 'gateway',
      name: 'API Gateway',
      region: MICROSERVICES_REGION_CAPTION,
      uptimeLabel: '100%',
      latencyMs: 12,
      health: 'ok',
      spark: [0.35, 0.42, 0.4, 0.55, 0.48, 0.62],
    },
    {
      kind: 'profiles',
      name: 'Perfiles',
      region: MICROSERVICES_REGION_CAPTION,
      uptimeLabel: '99.9%',
      latencyMs: 45,
      health: 'ok',
      spark: [0.55, 0.52, 0.58, 0.6, 0.57, 0.63],
    },
    {
      kind: 'catalog',
      name: 'Catálogo de productos',
      region: MICROSERVICES_REGION_CAPTION,
      uptimeLabel: '98.4%',
      latencyMs: 124,
      health: 'degraded',
      spark: [0.62, 0.58, 0.55, 0.52, 0.48, 0.44],
    },
    {
      kind: 'carts',
      name: 'Carritos',
      region: MICROSERVICES_REGION_CAPTION,
      uptimeLabel: '99.99%',
      latencyMs: 180,
      health: 'ok',
      spark: [0.45, 0.5, 0.52, 0.54, 0.53, 0.56],
    },
    {
      kind: 'wishlist',
      name: 'Wishlist',
      region: MICROSERVICES_REGION_CAPTION,
      uptimeLabel: '99.7%',
      latencyMs: 64,
      health: 'ok',
      spark: [0.32, 0.36, 0.42, 0.48, 0.5, 0.55],
    },
  ]
}
