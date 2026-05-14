import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { userMetricsParamsForPeriod } from '@/app/lib/metrics-user-query'
import { parseUserMetricsGatewayResponse, userMetricsToBarChartPoints } from '@/app/lib/user-metrics-gateway-response'

function UserMetricsGatewayStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/UserMetricsGateway',
  component: UserMetricsGatewayStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof UserMetricsGatewayStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const ParserYQueryParams: Story = {
  play: async () => {
    const q7 = userMetricsParamsForPeriod('7d', new Date('2025-05-12T12:00:00.000Z'))
    await expect(q7.interval).toBe('daily')
    await expect(q7.startDate < q7.endDate).toBe(true)

    const q90 = userMetricsParamsForPeriod('90d', new Date('2025-05-12T12:00:00.000Z'))
    await expect(q90.interval).toBe('weekly')

    const parsed = parseUserMetricsGatewayResponse({
      total_users_overall: 10,
      total_users_by_interval: { '2025-05-01T00:00:00.000Z': 2, '2025-05-03T00:00:00.000Z': 5 },
    })
    await expect(parsed?.totalUsersOverall).toBe(10)
    const pts = userMetricsToBarChartPoints(parsed!)
    await expect(pts).toHaveLength(2)
    await expect(pts[0].value).toBe(2)
    await expect(pts[1].value).toBe(5)

    const semanas = parseUserMetricsGatewayResponse({
      total_users_overall: 29,
      total_users_by_interval: { '2026-W18': 8, '2026-W15': 9, '2026-W17': 3, '2026-W16': 2, '2026-W19': 7 },
    })
    const ptsW = userMetricsToBarChartPoints(semanas!)
    await expect(ptsW.map((p) => p.label)).toEqual(['2026-W15', '2026-W16', '2026-W17', '2026-W18', '2026-W19'])
    await expect(ptsW.map((p) => p.value)).toEqual([9, 2, 3, 8, 7])

    await expect(parseUserMetricsGatewayResponse(null)).toBeNull()
  },
}
