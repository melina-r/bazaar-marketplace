import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { withCacheBust } from '@/app/lib/ui/cache-bust'

function CacheBustStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/CacheBust',
  component: CacheBustStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof CacheBustStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const Derivaciones: Story = {
  play: async () => {
    // URL ausente → se devuelve tal cual.
    await expect(withCacheBust(undefined, '123')).toBeUndefined()

    // Versión vacía o en blanco → no se agrega parámetro.
    await expect(withCacheBust('https://cdn/img.png', undefined)).toBe('https://cdn/img.png')
    await expect(withCacheBust('https://cdn/img.png', '   ')).toBe('https://cdn/img.png')

    // URL sin query → usa `?`.
    await expect(withCacheBust('https://cdn/img.png', '2026-05-01')).toBe(
      'https://cdn/img.png?v=2026-05-01',
    )

    // URL con query existente → usa `&` y escapa la versión.
    await expect(withCacheBust('https://cdn/img.png?w=64', 'a b')).toBe(
      'https://cdn/img.png?w=64&v=a%20b',
    )
  },
}
