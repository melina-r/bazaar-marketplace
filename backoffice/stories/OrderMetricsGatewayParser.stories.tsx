import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import {
  orderMetricsAmountToChartPoints,
  orderMetricsToChartPoints,
  orderMetricsToStatusSlices,
  orderMetricsTotalTransactedAmount,
  parseOrderMetricsGatewayResponse,
  type ParsedOrderMetrics,
} from '@/app/lib/order-metrics-gateway-response'
import { userMetricsParamsForPeriod } from '@/app/lib/metrics-user-query'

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
      amountTransactedByInterval: { '2026-05-01': 1500, '2026-05-02': 3200.5 },
    })
    await expect(ok).not.toBeNull()
    await expect(ok?.totalOrdersOverall).toBe(120)
    await expect(ok?.countsByStatus.paid).toBe(70)
    await expect(ok?.countsByInterval['2026-05-02']).toBe(25)
    await expect(ok?.amountsByInterval['2026-05-02']).toBe(3200.5)
    await expect(orderMetricsTotalTransactedAmount(ok!)).toBe(4700.5)

    // JSON con forma inesperada → null (sin throw).
    await expect(parseOrderMetricsGatewayResponse({ foo: 'bar' })).toBeNull()
    await expect(parseOrderMetricsGatewayResponse(null)).toBeNull()
  },
}

export const Slices: Story = {
  play: async () => {
    const metrics: ParsedOrderMetrics = {
      totalOrdersOverall: 100,
      countsByStatus: { pending: 30, paid: 70, weird: -5, delivered: 0 },
      countsByInterval: {},
      amountsByInterval: {},
    }
    const slices = orderMetricsToStatusSlices(metrics, (s) => s.toUpperCase())
    await expect(slices).toHaveLength(2)
    await expect(slices[0].label).toBe('PAID')
    await expect(slices[0].count).toBe(70)
    await expect(Math.round(slices[0].percent)).toBe(70)
    await expect(slices.find((s) => s.label === 'WEIRD')).toBeUndefined()
    await expect(slices.find((s) => s.label === 'DELIVERED')).toBeUndefined()

    const merged = orderMetricsToStatusSlices(
      {
        totalOrdersOverall: 18,
        countsByStatus: { CONFIRMED: 9, paid: 2, cancelled: 7 },
        countsByInterval: {},
        amountsByInterval: {},
      },
      (s) => s.toUpperCase(),
    )
    await expect(merged).toHaveLength(2)
    await expect(merged.find((s) => s.label === 'CONFIRMED')?.count).toBe(11)

    const empty = orderMetricsToStatusSlices(
      { totalOrdersOverall: 0, countsByStatus: {}, countsByInterval: {}, amountsByInterval: {} },
      (s) => s,
    )
    await expect(empty).toHaveLength(0)
  },
}

export const Barras: Story = {
  play: async () => {
    const range = userMetricsParamsForPeriod('7d', new Date('2026-05-02T12:00:00.000Z'))
    const points = orderMetricsToChartPoints(
      {
        totalOrdersOverall: 35,
        countsByStatus: {},
        countsByInterval: { '2026-05-01': 10, '2026-05-02': 25 },
        amountsByInterval: {},
      },
      'es-AR',
      range,
    )
    await expect(points.length).toBeGreaterThanOrEqual(2)
    await expect(points.find((p) => p.dayKey === '2026-05-01')?.value).toBe(10)
    await expect(points.find((p) => p.dayKey === '2026-05-02')?.value).toBe(25)
  },
}

export const MontoTransaccionado: Story = {
  play: async () => {
    const range = userMetricsParamsForPeriod('7d', new Date('2026-05-02T12:00:00.000Z'))
    const metrics: ParsedOrderMetrics = {
      totalOrdersOverall: 35,
      countsByStatus: {},
      countsByInterval: {},
      amountsByInterval: { '2026-05-01': 1000, '2026-05-02': 2500 },
    }
    const points = orderMetricsAmountToChartPoints(metrics, 'es-AR', range)
    await expect(points.find((p) => p.dayKey === '2026-05-02')?.value).toBe(2500)
    await expect(orderMetricsTotalTransactedAmount(metrics)).toBe(3500)
  },
}
