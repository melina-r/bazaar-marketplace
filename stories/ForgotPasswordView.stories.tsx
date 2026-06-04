import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import { ForgotPasswordView } from '@/app/components/auth/ForgotPasswordView'

const meta = {
  title: 'Bazaar/ForgotPasswordView',
  component: ForgotPasswordView,
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    onSubmit: fn(async () => {}),
  },
} satisfies Meta<typeof ForgotPasswordView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /reset your password/i })).toBeInTheDocument()

    await userEvent.type(canvas.getByPlaceholderText(/usuario@bazaar/i), 'curador@bazaar.com.ar')
    await userEvent.click(canvas.getByRole('button', { name: /send reset link/i }))

    await expect(args.onSubmit).toHaveBeenCalledWith('curador@bazaar.com.ar')
    await expect(await canvas.findByRole('status')).toHaveTextContent(/check your inbox/i)
  },
}

export const ConEmailPrecargado: Story = {
  args: {
    initialEmail: 'precargado@bazaar.com.ar',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByPlaceholderText(/usuario@bazaar/i)).toHaveValue('precargado@bazaar.com.ar')
  },
}

export const ValidacionEmailRequerido: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /send reset link/i }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(/enter your email/i)
  },
}

export const ConError: Story = {
  args: {
    onSubmit: fn(async () => {
      throw new Error('We could not send the recovery email. Try again.')
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByPlaceholderText(/usuario@bazaar/i), 'curador@bazaar.com.ar')
    await userEvent.click(canvas.getByRole('button', { name: /send reset link/i }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(/could not send the recovery email/i)
  },
}
