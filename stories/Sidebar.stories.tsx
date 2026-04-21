import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { expect, fn, userEvent, within } from 'storybook/test'

import { AdminShell } from '@/app/components/AdminShell'
import { Sidebar, SIDEBAR_WIDTH_COLLAPSED_PX, SIDEBAR_WIDTH_EXPANDED_PX } from '@/app/components/Sidebar'

const meta = {
  title: 'Bazaar/Sidebar',
  component: Sidebar,
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    onNavigate: fn(),
    onCollapsedChange: fn(),
  },
} satisfies Meta<typeof Sidebar>

export default meta
type Story = StoryObj<typeof meta>

export const Rail: Story = {
  args: {
    activeItem: 'dashboard',
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Bazaar')).toBeInTheDocument()

    const dashboard = canvas.getByRole('button', { name: /^dashboard$/i })
    await expect(dashboard).toHaveAttribute('aria-current', 'page')

    await userEvent.click(canvas.getByRole('button', { name: /^usuarios$/i }))
    await expect(args.onNavigate).toHaveBeenCalledWith('users')

    await userEvent.click(canvas.getByRole('button', { name: /^contraer$/i }))
    await expect(args.onCollapsedChange).toHaveBeenLastCalledWith(true)

    await userEvent.click(canvas.getByRole('button', { name: /expandir menú lateral/i }))
    await expect(args.onCollapsedChange).toHaveBeenLastCalledWith(false)
  },
}

export const Colapsada: Story = {
  args: {
    defaultCollapsed: true,
    activeItem: 'products',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Bazaar')).not.toBeVisible()
    await expect(canvas.getByRole('button', { name: /^productos$/i })).toHaveAttribute('aria-current', 'page')
  },
}

/** Rail + contenido: mismo patrón que `AdminShell` (anchos según estado colapsado / expandido). */
export const ConLayout: Story = {
  args: {
    activeItem: 'orders',
  },
  decorators: [
    (Story) => (
      <AdminShell sidebar={<Story />}>
        <Box sx={{ p: 4 }}>
          <Typography variant="body2" color="text.secondary">
            Contenido principal. El rail usa {SIDEBAR_WIDTH_EXPANDED_PX}px expandido o{' '}
            {SIDEBAR_WIDTH_COLLAPSED_PX}px colapsado (solo iconos).
          </Typography>
        </Box>
      </AdminShell>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: /^órdenes$/i })).toHaveAttribute('aria-current', 'page')
  },
}
