import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'

import { DashboardHeader } from '@/app/components/DashboardHeader'

const meta = {
  title: 'Bazaar/DashboardHeader',
  component: DashboardHeader,
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    onSearchChange: fn(),
    onProfileClick: fn(),
    onSettingsClick: fn(),
    onLogoutClick: fn(),
  },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof DashboardHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    expect(canvas.queryByRole('textbox', { name: /search the panel/i })).not.toBeInTheDocument()
    await expect(canvas.getByText('Curador Jefe')).toBeInTheDocument()
    expect(canvas.queryByRole('button', { name: /notifications/i })).not.toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: /change theme/i }))
    await expect(await doc.findByRole('menu', { name: /theme selector/i })).toBeInTheDocument()
    await userEvent.click(doc.getByRole('menuitem', { name: /slate dark/i }))

    await userEvent.click(canvas.getByRole('button', { name: /change language/i }))
    await expect(await doc.findByRole('menu', { name: /language selector/i })).toBeInTheDocument()
    await userEvent.click(doc.getByRole('menuitem', { name: /español/i }))
    await userEvent.keyboard('{Escape}')

    await userEvent.click(canvas.getByRole('button', { name: /menú de usuario/i }))
    await expect(await doc.findByText('Mi perfil')).toBeInTheDocument()
    await userEvent.click(doc.getByRole('menuitem', { name: /cerrar sesión/i }))
    await expect(args.onLogoutClick).toHaveBeenCalled()
  },
}

/** Buscador global (hoy desactivado en el shell; se mantiene la historia para regresiones). */
export const ConBusquedaGlobal: Story = {
  args: {
    showGlobalSearch: true,
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByPlaceholderText(/search products/i)).toBeInTheDocument()
    await userEvent.type(canvas.getByRole('textbox', { name: /search the panel/i }), 'orden')
    await expect(args.onSearchChange).toHaveBeenCalled()
  },
}

/** Botón hamburguesa para abrir el menú lateral en mobile (sólo visible en viewport chico). */
export const ConMenuMobile: Story = {
  args: {
    onMenuClick: fn(),
  },
  // El botón hamburguesa sólo se muestra en viewport chico (display xs/none en md+).
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const menuButton = canvas.getByRole('button', { name: /open navigation menu/i })
    await expect(menuButton).toBeInTheDocument()
    await userEvent.click(menuButton)
    await expect(args.onMenuClick).toHaveBeenCalled()
  },
}

export const SinAjustesEnMenu: Story = {
  args: {
    showSettingsLink: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)

    await userEvent.click(canvas.getByRole('button', { name: /user menu|menú de usuario/i }))
    await expect(await doc.findByRole('menuitem', { name: /my profile|mi perfil/i })).toBeInTheDocument()
    await expect(doc.queryByRole('menuitem', { name: /settings|ajustes/i })).not.toBeInTheDocument()
  },
}
