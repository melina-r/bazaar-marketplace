import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

import { CreateAdminUserCard } from '@/app/components/admin-users/CreateAdminUserCard'

const meta = {
  title: 'Bazaar/Administradores/Asignar rol admin (card)',
  component: CreateAdminUserCard,
  parameters: { layout: 'centered' },
  args: { onSubmit: fn() },
} satisfies Meta<typeof CreateAdminUserCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('textbox', { name: /firebase uid/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /grant role/i })).toBeInTheDocument()
  },
}

export const ValidaYEnvia: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)

    // Enviar vacío: muestra validación y NO dispara onSubmit.
    await userEvent.click(canvas.getByRole('button', { name: /grant role/i }))
    await expect(canvas.getByText(/enter a uid to continue/i)).toBeInTheDocument()
    await expect(args.onSubmit).not.toHaveBeenCalled()

    // Cargar un UID y enviar: dispara onSubmit con el valor recortado.
    await userEvent.type(canvas.getByRole('textbox', { name: /firebase uid/i }), '  8x2KaBcD  ')
    await userEvent.click(canvas.getByRole('button', { name: /grant role/i }))
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledWith('8x2KaBcD'))
  },
}

export const ConError: Story = {
  args: { errorMessage: 'No Firebase user exists with that UID.' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/no firebase user exists with that uid/i)).toBeInTheDocument()
  },
}

export const Cargando: Story = {
  args: { loading: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: /processing/i })).toBeDisabled()
    await expect(canvas.getByRole('textbox', { name: /firebase uid/i })).toBeDisabled()
  },
}
