import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { metricsChartKindForPeriod } from '@/app/lib/metrics-chart-kind'
import {
  chartAxisLabelStride,
  formatMetricsChartAxisTick,
  intervalCountsToChartPoints,
  sparseChartAxisLabels,
  type MetricsChartPoint,
} from '@/app/lib/metrics-chart-points'
import { userMetricsParamsForPeriod } from '@/app/lib/metrics-user-query'
import { parseUserMetricsGatewayResponse, userMetricsToChartPoints } from '@/app/lib/user-metrics-gateway-response'

function MetricsChartPointsStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/MetricsChartPoints',
  component: MetricsChartPointsStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof MetricsChartPointsStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const DailyRangeWithZeroFill: Story = {
  play: async () => {
    const range = userMetricsParamsForPeriod('7d', new Date('2025-05-12T12:00:00.000Z'))

    await expect(range.interval).toBe('daily')

    const q90 = userMetricsParamsForPeriod('90d', new Date('2025-05-12T12:00:00.000Z'))
    await expect(q90.interval).toBe('daily')

    const points = intervalCountsToChartPoints(
      {
        '2025-05-10T00:00:00.000Z': 4,
        '2025-05-12': 2,
      },
      'es-AR',
      range,
    )

    await expect(points).toHaveLength(7)
    await expect(points.filter((p) => p.value === 0).length).toBe(5)
    await expect(points.find((p) => p.dayKey === '2025-05-10')?.value).toBe(4)
    await expect(points.find((p) => p.dayKey === '2025-05-12')?.value).toBe(2)

    const parsed = parseUserMetricsGatewayResponse({
      total_users_overall: 6,
      total_users_by_interval: { '2025-05-11': 6 },
    })
    const userPoints = userMetricsToChartPoints(parsed!, 'es-AR', range)
    await expect(userPoints).toHaveLength(7)
    await expect(userPoints.find((p) => p.dayKey === '2025-05-11')?.value).toBe(6)

    await expect(metricsChartKindForPeriod('7d')).toBe('bar')
    await expect(metricsChartKindForPeriod('30d')).toBe('area')
    await expect(metricsChartKindForPeriod('90d')).toBe('area')
    await expect(chartAxisLabelStride(90)).toBe(7)
  },
}

export const EjeSparseYClavesInvalidas: Story = {
  play: async () => {
    const points: MetricsChartPoint[] = Array.from({ length: 12 }, (_, index) => ({
      dayKey: `2025-05-${String(index + 1).padStart(2, '0')}`,
      label: `D${index + 1}`,
      value: index,
    }))

    await expect(chartAxisLabelStride(6)).toBe(1)
    await expect(chartAxisLabelStride(20)).toBe(5)
    await expect(sparseChartAxisLabels(points)).toEqual([
      'D1',
      '',
      '',
      '',
      '',
      'D6',
      '',
      '',
      '',
      '',
      'D11',
      'D12',
    ])
    await expect(formatMetricsChartAxisTick(points, '2025-05-06', 'tick')).toBe('D6')
    await expect(formatMetricsChartAxisTick(points, '2025-05-06', 'tooltip')).toBe('D6')
    await expect(formatMetricsChartAxisTick(points, '2025-05-07', 'tick')).toBe('')
    await expect(formatMetricsChartAxisTick(points, 'missing', 'tick')).toBe('missing')

    const range = {
      startDate: '2025-05-10T00:00:00.000Z',
      endDate: '2025-05-11T23:59:59.999Z',
    }
    const sparse = intervalCountsToChartPoints({ 'not-a-date': 9, '2025-05-10': 3 }, 'en-US', range)
    await expect(sparse).toHaveLength(2)
    await expect(sparse.every((point) => point.value === 0 || point.dayKey === '2025-05-10')).toBe(true)
    await expect(sparse.find((point) => point.dayKey === '2025-05-10')?.value).toBe(3)
  },
}
