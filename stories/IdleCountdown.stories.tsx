import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { formatIdleCountdown, idleCountdownProgress } from '@/app/lib/auth/idle-countdown'

function IdleCountdownStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/IdleCountdown',
  component: IdleCountdownStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof IdleCountdownStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const Formato: Story = {
  play: async () => {
    await expect(formatIdleCountdown(60_000)).toBe('1:00')
    await expect(formatIdleCountdown(45_000)).toBe('0:45')
    await expect(formatIdleCountdown(9_000)).toBe('0:09')
    // Redondea hacia arriba el segundo en curso.
    await expect(formatIdleCountdown(8_400)).toBe('0:09')
    // Nunca negativo.
    await expect(formatIdleCountdown(-500)).toBe('0:00')
  },
}

export const Progreso: Story = {
  play: async () => {
    await expect(idleCountdownProgress(60_000, 60_000)).toBe(100)
    await expect(idleCountdownProgress(30_000, 60_000)).toBe(50)
    await expect(idleCountdownProgress(0, 60_000)).toBe(0)
    // Acota a 0–100 y evita división por cero.
    await expect(idleCountdownProgress(90_000, 60_000)).toBe(100)
    await expect(idleCountdownProgress(-10, 60_000)).toBe(0)
    await expect(idleCountdownProgress(10, 0)).toBe(0)
  },
}
