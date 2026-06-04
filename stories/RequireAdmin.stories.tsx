import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import type { ReactNode } from 'react'

import {
  AuthContext,
  type AuthContextValue,
  type AuthState,
} from '@/app/lib/auth/auth-context'
import { RequireAdmin } from '@/app/lib/auth/require-admin'

function makeAuth(state: AuthState, signInError: string | null = null): AuthContextValue {
  return {
    state,
    signInError,
    signIn: fn(async () => {}) as AuthContextValue['signIn'],
    signOut: fn(async () => {}) as AuthContextValue['signOut'],
    resetPassword: fn(async () => {}) as AuthContextValue['resetPassword'],
  }
}

function ProtectedContent() {
  return <div data-testid="protected">Contenido del panel</div>
}

type DemoProps = {
  value: AuthContextValue
  children?: ReactNode
}

function RequireAdminDemo({ value, children }: DemoProps) {
  return (
    <AuthContext.Provider value={value}>
      <RequireAdmin>{children ?? <ProtectedContent />}</RequireAdmin>
    </AuthContext.Provider>
  )
}

const meta = {
  title: 'Bazaar/Auth/RequireAdmin',
  component: RequireAdminDemo,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof RequireAdminDemo>

export default meta
type Story = StoryObj<typeof meta>

export const Cargando: Story = {
  args: { value: makeAuth({ status: 'loading' }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const status = await canvas.findByRole('status', { name: /loading session/i })
    await expect(status).toBeInTheDocument()
    await expect(canvas.queryByTestId('protected')).not.toBeInTheDocument()
  },
}

export const SignedOutMuestraLogin: Story = {
  args: { value: makeAuth({ status: 'signed-out' }) },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole('heading', { level: 2, name: /welcome back/i }),
    ).toBeInTheDocument()
    await expect(canvas.queryByTestId('protected')).not.toBeInTheDocument()

    await userEvent.type(canvas.getByRole('textbox', { name: /^email$/i }), 'admin@bazaar.test')
    await userEvent.type(canvas.getByLabelText('Password'), 'pw123456')
    await userEvent.click(canvas.getByRole('button', { name: /sign in/i }))

    await expect(args.value.signIn).toHaveBeenCalledWith('admin@bazaar.test', 'pw123456')
  },
}

export const SignedOutConErrorPropaga: Story = {
  args: {
    value: makeAuth({ status: 'signed-out' }, 'Your session expired. Sign in again.'),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const alert = await canvas.findByRole('alert')
    await expect(alert).toHaveTextContent(/session expired/i)
  },
}

export const SignedInMuestraChildren: Story = {
  args: {
    value: makeAuth({
      status: 'signed-in',
      user: { uid: 'u1', email: 'admin@bazaar.test', displayName: 'Admin' },
      isSuperAdmin: true,
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('protected')).toBeInTheDocument()
    await expect(
      canvas.queryByRole('heading', { level: 2, name: /welcome back/i }),
    ).not.toBeInTheDocument()
  },
}
