import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import { Login } from '@/app/components/Login'

const meta = {
  title: 'Bazaar/Login',
  component: Login,
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    onSubmit: fn(),
    onGoogleClick: fn(),
    errorMessage: null,
  },
} satisfies Meta<typeof Login>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { level: 2, name: /welcome back/i })).toBeInTheDocument()

    await userEvent.type(canvas.getByRole('textbox', { name: /^email$/i }), 'admin@bazaar.com.ar')
    await userEvent.type(canvas.getByLabelText(/^password$/i), 'bazaar1234')
    await userEvent.click(canvas.getByRole('button', { name: /sign in/i }))

    await expect(args.onSubmit).toHaveBeenCalledWith({
      email: 'admin@bazaar.com.ar',
      password: 'bazaar1234',
    })
  },
}

export const ContinuarConGoogle: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /continue with google/i }))
    await expect(args.onGoogleClick).toHaveBeenCalled()
  },
}

export const ConError: Story = {
  args: {
    errorMessage: 'Incorrect email or password. Try again.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const alert = await canvas.findByRole('alert')
    await expect(alert).toHaveTextContent(/incorrect email or password/i)
  },
}

export const RecuperarContraseña: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    // El enlace navega a la página pública de recuperación, arrastrando el email tipeado.
    await userEvent.type(canvas.getByRole('textbox', { name: /^email$/i }), 'curador@bazaar.com.ar')

    const link = canvas.getByRole('link', { name: /forgot it/i })
    await expect(link).toHaveAttribute(
      'href',
      '/forgot-password?email=curador%40bazaar.com.ar',
    )
  },
}

export const MostrarContraseña: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Texto exacto: /contraseña/i también matchea el aria-label "Mostrar contraseña".
    const input = canvas.getByLabelText('Password')
    await userEvent.type(input, 'clave123')
    await expect(input).toHaveAttribute('type', 'password')

    await userEvent.click(canvas.getByRole('button', { name: /show password/i }))
    await expect(input).toHaveAttribute('type', 'text')

    await userEvent.click(canvas.getByRole('button', { name: /hide password/i }))
    await expect(input).toHaveAttribute('type', 'password')
  },
}
