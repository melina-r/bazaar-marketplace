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
      pageSize: 5,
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

/** Array raíz → `parseBffPaginatedList` / `registeredAtFromField`. */
export const ArrayRaizYEnvelopeTotalCero: Story = {
  play: async () => {
    const fromArray = parseUsersGatewayResponse([
      {
        id: 'u-arr',
        email: 'x@y.com',
        subtitle: '',
        registeredAt: '   ',
        blocked: true,
      },
    ])
    await expect(fromArray.rows).toHaveLength(1)
    await expect(fromArray.page).toBe(1)

    const totalCeroFilasSi = parseUsersGatewayResponse({
      users: [{ id: 'u1', email: 'e@mail.com', fullName: '  ' }],
      total: 0,
      page: 1,
      pageSize: 5,
    })
    await expect(totalCeroFilasSi.total).toBe(1)
    await expect(totalCeroFilasSi.rows[0].subtitle).toBe('—')

    const meta = parseUsersGatewayResponse({
      users: [{ id: 'u2', email: 'a@b.co' }],
      total: 7,
      page: 2,
      pageSize: 11,
    })
    await expect(meta.page).toBe(2)
    await expect(meta.pageSize).toBe(11)
  },
}
