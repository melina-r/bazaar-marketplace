import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import {
  orderMetricsToBarChartPoints,
  orderMetricsToStatusSlices,
  parseOrderMetricsGatewayResponse,
  type ParsedOrderMetrics,
} from '@/app/lib/order-metrics-gateway-response'

function OrderMetricsParserStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/OrderMetricsGatewayParser',
  component: OrderMetricsParserStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof OrderMetricsParserStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const Parse: Story = {
  play: async () => {
    const ok = parseOrderMetricsGatewayResponse({
      totalOrdersOverall: 120,
      ordersByStatus: { paid: 70, pending: 30, cancelled: 20 },
      ordersByInterval: { '2026-05-01': 10, '2026-05-02': 25 },
    })
    await expect(ok).not.toBeNull()
    await expect(ok?.totalOrdersOverall).toBe(120)
    await expect(ok?.countsByStatus.paid).toBe(70)
    await expect(ok?.countsByInterval['2026-05-02']).toBe(25)

    // JSON con forma inesperada → null (sin throw).
    await expect(parseOrderMetricsGatewayResponse({ foo: 'bar' })).toBeNull()
    await expect(parseOrderMetricsGatewayResponse(null)).toBeNull()
  },
}

export const Slices: Story = {
  play: async () => {
    const metrics: ParsedOrderMetrics = {
      totalOrdersOverall: 100,
      countsByStatus: { pending: 30, paid: 70, weird: -5 },
      countsByInterval: {},
    }
    const slices = orderMetricsToStatusSlices(metrics, (s) => s.toUpperCase())
    // Orden desc por cantidad: paid (70) primero.
    await expect(slices[0].label).toBe('PAID')
    await expect(Math.round(slices[0].percent)).toBe(70)
    // Cantidad negativa se clampa a 0%.
    const weird = slices.find((s) => s.label === 'WEIRD')
    await expect(weird?.percent).toBe(0)

    // Mapa vacío → sin slices.
    const empty = orderMetricsToStatusSlices(
      { totalOrdersOverall: 0, countsByStatus: {}, countsByInterval: {} },
      (s) => s,
    )
    await expect(empty).toHaveLength(0)
  },
}

export const Barras: Story = {
  play: async () => {
    const points = orderMetricsToBarChartPoints({
      totalOrdersOverall: 35,
      countsByStatus: {},
      countsByInterval: { '2026-05-01': 10, '2026-05-02': 25 },
    })
    await expect(points).toHaveLength(2)
    await expect(points[0].value).toBe(10)
  },
}
