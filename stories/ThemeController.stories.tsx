import React from 'react'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

import { ThemeControllerProvider, useThemeController } from '@/app/theme-context'

function ThemeIdReader() {
  const { themeId } = useThemeController()
  return (
    <Typography component="div" role="status" aria-label="Current theme">
      {themeId}
    </Typography>
  )
}

function Demo({ preset }: { preset: 'valid' | 'invalid' }) {
  if (typeof window !== 'undefined') {
    if (preset === 'valid') window.localStorage.setItem('bazaar-admin:theme', 'slate-dark')
    if (preset === 'invalid') window.localStorage.setItem('bazaar-admin:theme', 'nope')
  }

  return (
    <ThemeControllerProvider>
      <Box sx={{ bgcolor: 'background.default', p: 2 }}>
        <ThemeIdReader />
      </Box>
    </ThemeControllerProvider>
  )
}

// Nota: ya no necesitamos ErrorBoundary porque `useThemeController` tiene fallback seguro.


const meta = {
  title: 'Bazaar/ThemeController',
  component: Demo,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Demo>

export default meta
type Story = StoryObj<typeof meta>

export const LeeLocalStorageValido: Story = {
  args: { preset: 'valid' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status', { name: /current theme/i })).toHaveTextContent('slate-dark')
  },
}

export const LeeLocalStorageInvalido: Story = {
  args: { preset: 'invalid' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status', { name: /current theme/i })).toHaveTextContent('cozy-light')
  },
}

export const HookSinProviderUsaFallback: Story = {
  args: { preset: 'valid' },
  parameters: {
    /** Sin `ThemeControllerProvider` global: ejercita el fallback de `useThemeController`. */
    themeControllerProvider: false,
  },
  render: () => (
    <Box sx={{ bgcolor: 'background.default', p: 2 }}>
      <ThemeIdReader />
    </Box>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status', { name: /current theme/i })).toHaveTextContent('cozy-light')
  },
}

