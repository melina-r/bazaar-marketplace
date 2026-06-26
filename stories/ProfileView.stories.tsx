import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

import { ProfileView } from '@/app/components/profile/ProfileView'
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
  title: 'Bazaar/Perfil/ProfileView',
  component: ProfileView,
  parameters: { layout: 'centered' },
  args: {
    profile: sampleProfile,
    roleLabel: 'Admin',
  },
} satisfies Meta<typeof ProfileView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Curador Jefe')).toBeInTheDocument()
    await expect(canvas.getByText('@curador.jefe')).toBeInTheDocument()
    await expect(canvas.getByText('curador.jefe@bazaar.test')).toBeInTheDocument()
    await expect(canvas.getByText('uid-curador-jefe')).toBeInTheDocument()
    await expect(canvas.getByText('Admin')).toBeInTheDocument()
    await expect(canvas.queryByRole('button', { name: /edit profile/i })).not.toBeInTheDocument()
  },
}

export const ConEdicion: Story = {
  name: 'Con botón de edición',
  args: { onEditClick: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /edit profile/i }))
    await waitFor(() => expect(args.onEditClick).toHaveBeenCalledTimes(1))
  },
}

export const Superadmin: Story = {
  args: { roleLabel: 'Superadmin', isSuperAdmin: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Superadmin')).toBeInTheDocument()
  },
}

export const SinEdicion: Story = {
  name: 'Sin botón de edición',
  args: { onEditClick: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('button', { name: /edit profile/i })).not.toBeInTheDocument()
  },
}

const minimalBlockedProfile: AdminUserProfileRow = {
  id: 99,
  userId: '',
  username: 'sin.datos',
  email: '',
  firstName: '',
  lastName: '',
  imageUri: undefined,
  dni: '',
  location: '',
  createdAt: '2024-01-15T08:00:00.000Z',
  updatedAt: '',
  adminStatus: 'blocked',
}

export const BloqueadoYMinimo: Story = {
  name: 'Bloqueado / datos mínimos',
  args: { profile: minimalBlockedProfile, roleLabel: 'Admin' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Sin nombre/apellido, cae al username como título.
    await expect(canvas.getByText('sin.datos')).toBeInTheDocument()
    // Estado bloqueado.
    await expect(canvas.getByText(/blocked/i)).toBeInTheDocument()
    // Campos vacíos se muestran como guion (email, dni, ubicación, userId).
    await expect(canvas.getAllByText('—').length).toBeGreaterThanOrEqual(4)
  },
}
