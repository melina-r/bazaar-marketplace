'use client'

import { useQueries } from '@tanstack/react-query'

import { MicroservicesSection, type MicroservicesSectionItem } from '@/app/components/dashboard/MicroservicesSection'
import type { TranslationKey } from '@/app/i18n/messages/types'
import { useTranslations } from '@/app/i18n/use-translations'
import { bffFetch } from '@/app/lib/api/fetch'
import {
  microserviceCardFromProbe,
  type MicroserviceProbeSummary,
} from '@/app/lib/dashboard-microservices-health'
import { BFF_GATEWAY_HEALTH, bffGatewayAdminReadyzPath } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

/** RTT navegador → BFF Next → (proxy) gateway upstream y vuelta; no es solo latencia del microservicio. */
async function timedBffGet(url: string): Promise<MicroserviceProbeSummary> {
  const t0 = performance.now()
  try {
    const res = await bffFetch(url, { cache: 'no-store' }, { skipUnauthorizedHandler: true })
    const latencyMs = Math.round(performance.now() - t0)
    return { ok: res.ok, latencyMs }
  } catch {
    return { ok: false, latencyMs: Math.round(performance.now() - t0) }
  }
}

const DASHBOARD_MICROSERVICE_PROBE_SLOTS = [
  {
    probeKey: 'gateway' as const,
    kind: 'gateway' as const,
    nameKey: 'dashboard.microservices.services.gateway' as TranslationKey,
    bffUrl: BFF_GATEWAY_HEALTH,
  },
  {
    probeKey: 'products' as const,
    kind: 'catalog' as const,
    nameKey: 'dashboard.microservices.services.catalog' as TranslationKey,
    bffUrl: bffGatewayAdminReadyzPath('products'),
  },
  {
    probeKey: 'profiles' as const,
    kind: 'profiles' as const,
    nameKey: 'dashboard.microservices.services.profiles' as TranslationKey,
    bffUrl: bffGatewayAdminReadyzPath('profiles'),
  },
  {
    probeKey: 'carts' as const,
    kind: 'carts' as const,
    nameKey: 'dashboard.microservices.services.carts' as TranslationKey,
    bffUrl: bffGatewayAdminReadyzPath('carts'),
  },
  {
    probeKey: 'wishlists' as const,
    kind: 'wishlist' as const,
    nameKey: 'dashboard.microservices.services.wishlist' as TranslationKey,
    bffUrl: bffGatewayAdminReadyzPath('wishlists'),
  },
  {
    probeKey: 'orders' as const,
    kind: 'orders' as const,
    nameKey: 'dashboard.microservices.services.orders' as TranslationKey,
    bffUrl: bffGatewayAdminReadyzPath('orders'),
  },
  {
    probeKey: 'reviews' as const,
    kind: 'reviews' as const,
    nameKey: 'dashboard.microservices.services.reviews' as TranslationKey,
    bffUrl: bffGatewayAdminReadyzPath('reviews'),
  },
  {
    probeKey: 'payments' as const,
    kind: 'payments' as const,
    nameKey: 'dashboard.microservices.services.payments' as TranslationKey,
    bffUrl: bffGatewayAdminReadyzPath('payments'),
  },
  {
    probeKey: 'notifications' as const,
    kind: 'notifications' as const,
    nameKey: 'dashboard.microservices.services.notifications' as TranslationKey,
    bffUrl: bffGatewayAdminReadyzPath('notifications'),
  },
] as const

/** Una query por probe; cada tarjeta puede pasar de skeleton a datos en cuanto responde, sin esperar al resto. */
export function DashboardMicroservicesClient() {
  const { t } = useTranslations()

  const queryResults = useQueries({
    queries: DASHBOARD_MICROSERVICE_PROBE_SLOTS.map((slot) => ({
      queryKey: adminQueryKeys.dashboardMicroserviceProbe(slot.probeKey),
      queryFn: async (): Promise<MicroserviceProbeSummary> => {
        try {
          return await timedBffGet(slot.bffUrl)
        } catch {
          return { ok: false, latencyMs: 0 }
        }
      },
      retry: false,
    })),
  })

  const items: MicroservicesSectionItem[] = DASHBOARD_MICROSERVICE_PROBE_SLOTS.map((slot, i) => {
    const serviceName = t(slot.nameKey)
    const q = queryResults[i]
    if (q.isPending) {
      return { loading: true as const, kind: slot.kind, name: serviceName }
    }
    const probe = q.data ?? { ok: false, latencyMs: 0 }
    return {
      ...microserviceCardFromProbe({ kind: slot.kind, name: serviceName }, probe),
      uptimeLabel: probe.ok ? t('dashboard.microservices.probeReady') : t('dashboard.microservices.probeNoResponse'),
    }
  })

  return <MicroservicesSection items={items} />
}
