import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { dateFromGatewayAdminIso } from '@/app/lib/gateway/date-from-gateway-admin-iso'

function GatewayAdminIsoStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/DateFromGatewayAdminIso',
  component: GatewayAdminIsoStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof GatewayAdminIsoStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const DerivacionesIso: Story = {
  play: async () => {
    await expect(Number.isNaN(dateFromGatewayAdminIso('').getTime())).toBe(true)
    await expect(Number.isNaN(dateFromGatewayAdminIso('   ').getTime())).toBe(true)

    const utcZ = dateFromGatewayAdminIso('2026-05-09T06:05:03.546109Z').toISOString()
    await expect(utcZ).toBe('2026-05-09T06:05:03.546Z')

    const sinOffsets = dateFromGatewayAdminIso('2026-05-09T06:05:03.546109').toISOString()
    await expect(sinOffsets).toBe('2026-05-09T06:05:03.546Z')

    const conOffset = dateFromGatewayAdminIso('2026-05-09T06:05:03+0300').getTime()
    await expect(Number.isFinite(conOffset)).toBe(true)

    // Sin `\d{2}:\d{2}:\d{2}` ni designador de zona: cae en `new Date(s)` “genérico”.
    const sinSegundosNiZona = dateFromGatewayAdminIso('2026-05-09T06:05')
    await expect(Number.isFinite(sinSegundosNiZona.getTime())).toBe(true)
  },
}
