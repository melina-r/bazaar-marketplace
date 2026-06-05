import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import React from 'react'

import Box from '@mui/material/Box'

import { SessionTimeoutDialog } from '@/app/components/auth/SessionTimeoutDialog'

function DialogHarness({
  initialOpen = true,
  remainingMs = 45_000,
  totalMs = 60_000,
  onStay: onStaySpy = fn(),
  onSignOut: onSignOutSpy = fn(),
}: {
  initialOpen?: boolean
  remainingMs?: number
  totalMs?: number
  onStay?: () => void
  onSignOut?: () => void
}) {
  const [open, setOpen] = React.useState(initialOpen)
  return (
    <Box sx={{ p: 2, minHeight: '40vh' }}>
      <SessionTimeoutDialog
        open={open}
        remainingMs={remainingMs}
        totalMs={totalMs}
        onStay={() => {
          onStaySpy()
          setOpen(false)
        }}
        onSignOut={() => {
          onSignOutSpy()
          setOpen(false)
        }}
      />
    </Box>
  )
}

const meta = {
  title: 'Bazaar/Auth/Session timeout dialog',
  component: DialogHarness,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DialogHarness>

export default meta
type Story = StoryObj<typeof meta>

export const SeguirEnSesion: Story = {
  args: { onStay: fn(), onSignOut: fn() },
  play: async ({ args, canvasElement }) => {
    const doc = within(canvasElement.ownerDocument.body)

    await expect(await doc.findByRole('dialog', { name: /are you still there/i })).toBeInTheDocument()
    // La cuenta regresiva muestra m:ss (45_000 ms → 0:45).
    await expect(doc.getByRole('timer')).toHaveTextContent('0:45')

    await userEvent.click(doc.getByRole('button', { name: /stay signed in/i }))
    await expect(args.onStay).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(doc.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 4000 })
  },
}

export const CerrarSesionAhora: Story = {
  args: { onStay: fn(), onSignOut: fn() },
  play: async ({ args, canvasElement }) => {
    const doc = within(canvasElement.ownerDocument.body)

    await expect(await doc.findByRole('dialog', { name: /are you still there/i })).toBeInTheDocument()
    await userEvent.click(doc.getByRole('button', { name: /sign out now/i }))
    await expect(args.onSignOut).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(doc.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 4000 })
  },
}

export const PorExpirar: Story = {
  args: { remainingMs: 8_000, totalMs: 60_000 },
  play: async ({ canvasElement }) => {
    const doc = within(canvasElement.ownerDocument.body)
    await expect(await doc.findByRole('dialog')).toBeInTheDocument()
    await expect(doc.getByRole('timer')).toHaveTextContent('0:08')
  },
}
