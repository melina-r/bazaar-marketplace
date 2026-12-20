import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { createAppTheme } from '@/app/theme'
import { softStatusChipColors, tintedAvatarColors, type StatusChipTone } from '@/app/lib/ui/status-chip-colors'

function StatusChipColorsStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/StatusChipColors',
  component: StatusChipColorsStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof StatusChipColorsStoryShell>

export default meta
type Story = StoryObj<typeof meta>

const tones: StatusChipTone[] = ['success', 'info', 'warning', 'error', 'brand', 'neutral']

export const TonosClaroYOscuro: Story = {
  play: async () => {
    for (const mode of ['cozy-light', 'slate-dark'] as const) {
      const theme = createAppTheme(mode)
      for (const tone of tones) {
        const colors = softStatusChipColors(theme, tone)
        await expect(colors.bgcolor.length).toBeGreaterThan(0)
        await expect(colors.color.length).toBeGreaterThan(0)
        await expect(colors.border.length).toBeGreaterThan(0)
      }
      const avatar = tintedAvatarColors(theme)
      await expect(avatar.bgcolor.length).toBeGreaterThan(0)
      await expect(avatar.color.length).toBeGreaterThan(0)
    }

    const light = createAppTheme('cozy-light')
    const dark = createAppTheme('slate-dark')
    await expect(softStatusChipColors(light, 'neutral').color).not.toBe(
      softStatusChipColors(dark, 'neutral').color,
    )
  },
}
