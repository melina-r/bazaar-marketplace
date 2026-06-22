import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { isKnownOrderStatusKey, orderStatusTone } from '@/app/lib/orders/order-status-format'

function OrderStatusStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/OrderStatusFormat',
  component: OrderStatusStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof OrderStatusStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const Tono: Story = {
  play: async () => {
    await expect(orderStatusTone('pending')).toBe('warning')
    await expect(orderStatusTone('paid')).toBe('info')
    await expect(orderStatusTone('confirmed')).toBe('info')
    await expect(orderStatusTone('shipped')).toBe('success')
    await expect(orderStatusTone('delivered')).toBe('success')
    await expect(orderStatusTone('completed')).toBe('success')
    await expect(orderStatusTone('fulfilled')).toBe('success')
    await expect(orderStatusTone('cancelled')).toBe('warning')
    await expect(orderStatusTone('canceled')).toBe('warning')
    await expect(orderStatusTone('rejected')).toBe('error')
    await expect(orderStatusTone('refund_in_progress')).toBe('warning')
    await expect(orderStatusTone('  PAID ')).toBe('info')
    await expect(orderStatusTone('CONFIRMED')).toBe('info')
    await expect(orderStatusTone('weird-status')).toBe('neutral')
  },
}

export const ClaveConocida: Story = {
  play: async () => {
    await expect(isKnownOrderStatusKey('pending')).toBe(true)
    await expect(isKnownOrderStatusKey(' Delivered ')).toBe(true)
    await expect(isKnownOrderStatusKey('CONFIRMED')).toBe(true)
    await expect(isKnownOrderStatusKey('completed')).toBe(true)
    await expect(isKnownOrderStatusKey('unknown')).toBe(false)
  },
}
