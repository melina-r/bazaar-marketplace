import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

import { ProfileSettingsForm } from '@/app/components/profile/ProfileSettingsForm'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

const sampleProfile: AdminUserProfileRow = {
  id: 1,
  userId: 'uid-curador-jefe',
  username: 'curador.jefe',
  email: 'curador.jefe@bazaar.test',
  firstName: 'Curador',
  lastName: 'Jefe',
  imageUri: undefined,
  dni: '30111222',
  location: 'CABA, AR',
  createdAt: '2023-04-01T10:00:00.000Z',
  updatedAt: '2025-05-20T18:30:00.000Z',
  adminStatus: 'allowed',
}

const meta = {
  title: 'Bazaar/Perfil/ProfileSettingsForm',
  component: ProfileSettingsForm,
  parameters: { layout: 'centered' },
  args: {
    profile: sampleProfile,
    onSubmit: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof ProfileSettingsForm>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('textbox', { name: /first name/i })).toHaveValue('Curador')
    await expect(canvas.getByRole('textbox', { name: /last name/i })).toHaveValue('Jefe')
    await expect(canvas.getByRole('textbox', { name: /^email$/i })).toBeDisabled()
  },
}

export const ValidaYEnvia: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)

    // Vaciar un requerido y enviar: muestra validación y NO dispara onSubmit.
    const firstName = canvas.getByRole('textbox', { name: /first name/i })
    await userEvent.clear(firstName)
    await userEvent.click(canvas.getByRole('button', { name: /save changes/i }))
    await expect(args.onSubmit).not.toHaveBeenCalled()

    // Completar de nuevo y enviar: dispara onSubmit con el payload.
    await userEvent.type(firstName, 'Curadora')
    await userEvent.click(canvas.getByRole('button', { name: /save changes/i }))
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: 'Curadora',
          lastName: 'Jefe',
          username: 'curador.jefe',
          email: 'curador.jefe@bazaar.test',
        }),
      ),
    )
  },
}

export const SaveDeshabilitadoSinCambios: Story = {
  name: 'Save deshabilitado sin cambios',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const save = canvas.getByRole('button', { name: /save changes/i })

    // Sin cambios: deshabilitado.
    await expect(save).toBeDisabled()

    // Al editar un campo se habilita.
    await userEvent.type(canvas.getByRole('textbox', { name: /location/i }), ' Centro')
    await expect(save).toBeEnabled()
  },
}

export const ConError: Story = {
  args: { errorMessage: 'Could not update the profile.' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/could not update the profile/i)).toBeInTheDocument()
  },
}

export const Cargando: Story = {
  args: { loading: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: /processing/i })).toBeDisabled()
    await expect(canvas.getByRole('textbox', { name: /first name/i })).toBeDisabled()
  },
}
