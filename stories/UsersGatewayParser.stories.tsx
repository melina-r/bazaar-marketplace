import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { parseUsersGatewayResponse } from '@/app/lib/users-gateway-response'

function UsersGatewayParserStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/UsersGatewayParser',
  component: UsersGatewayParserStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof UsersGatewayParserStoryShell>

export default meta
type Story = StoryObj<typeof meta>

/** `readRegisteredAt`: sin strings de fecha, solo epoch en `createdAt`. */
export const FechaDesdeMillis: Story = {
  play: async () => {
    const r = parseUsersGatewayResponse({
      users: [
        {
          id: 'u1',
          email: 'a@b.com',
          fullName: 'A',
          registeredAt: 1_704_000_000_000,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 4,
    })
    await expect(r.rows).toHaveLength(1)
    await expect(r.rows[0].registeredAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  },
}

export const RaizInvalida: Story = {
  play: async () => {
    const r = parseUsersGatewayResponse(null)
    await expect(r.rows).toHaveLength(0)
    await expect(r.total).toBe(0)
  },
}
