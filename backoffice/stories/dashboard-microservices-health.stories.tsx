import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import {
  getDecorativeMicroserviceItems,
  mapProbesToMicroserviceItems,
  microserviceCardFromProbe,
} from '@/app/lib/dashboard-microservices-health'

function DashboardMicroservicesHealthStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/DashboardMicroservicesHealth',
  component: DashboardMicroservicesHealthStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DashboardMicroservicesHealthStoryShell>

export default meta
type Story = StoryObj<typeof meta>

/** Cubre agregadores y `sparkFromLatency` (valores finitos / no finitos) sin montar probes HTTP. */
export const AgregadoresYSparks: Story = {
  play: async () => {
    const decorative = getDecorativeMicroserviceItems()
    await expect(decorative).toHaveLength(7)
    await expect(decorative.some((it) => it.kind === 'wishlist')).toBe(true)
    await expect(decorative.some((it) => it.kind === 'payments')).toBe(true)
    await expect(decorative.some((it) => it.kind === 'orders')).toBe(true)

    const mapped = mapProbesToMicroserviceItems({
      gateway: { ok: true, latencyMs: 12 },
      products: { ok: false, latencyMs: 400 },
      profiles: { ok: true, latencyMs: 33 },
      carts: { ok: false, latencyMs: 0 },
      wishlists: { ok: true, latencyMs: 60 },
      payments: { ok: true, latencyMs: 38 },
      orders: { ok: false, latencyMs: 500 },
    })
    await expect(mapped).toHaveLength(7)
    await expect(mapped.some((it) => it.kind === 'payments' && it.health === 'ok')).toBe(true)
    await expect(mapped.some((it) => it.kind === 'orders' && it.health === 'degraded')).toBe(true)
    await expect(mapped.filter((it) => it.health === 'degraded')).toHaveLength(3)
    await expect(mapped.filter((it) => it.health === 'ok')).toHaveLength(4)

    const nanSpark = microserviceCardFromProbe({ kind: 'gateway', name: 'X' }, { ok: false, latencyMs: Number.NaN })
    await expect(Number.isFinite(nanSpark.latencyMs)).toBe(false)
    await expect(nanSpark.health).toBe('degraded')
    await expect(nanSpark.spark?.length).toBe(6)
  },
}
