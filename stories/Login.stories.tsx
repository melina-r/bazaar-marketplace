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
    await expect(canvas.getByRole('heading', { level: 2, name: /hola de nuevo/i })).toBeInTheDocument()

    await userEvent.type(canvas.getByRole('textbox', { name: /^email$/i }), 'operador@ejemplo.test')
    await userEvent.type(canvas.getByLabelText(/^contraseña$/i), 'secreto123')
    await userEvent.click(canvas.getByRole('button', { name: /ingresar/i }))

    await expect(args.onSubmit).toHaveBeenCalledWith({
      email: 'operador@ejemplo.test',
      password: 'secreto123',
    })
  },
}

export const ContinuarConGoogle: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /continuar con google/i }))
    await expect(args.onGoogleClick).toHaveBeenCalled()
  },
}

export const ConError: Story = {
  args: {
    errorMessage: 'Correo o contraseña incorrectos. Probá de nuevo.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const alert = await canvas.findByRole('alert')
    await expect(alert).toHaveTextContent(/incorrectos/i)
  },
}

export const MostrarContraseña: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Texto exacto: /contraseña/i también matchea el aria-label "Mostrar contraseña".
    const input = canvas.getByLabelText('Contraseña')
    await userEvent.type(input, 'clave123')
    await expect(input).toHaveAttribute('type', 'password')

    await userEvent.click(canvas.getByRole('button', { name: /mostrar contraseña/i }))
    await expect(input).toHaveAttribute('type', 'text')

    await userEvent.click(canvas.getByRole('button', { name: /ocultar contraseña/i }))
    await expect(input).toHaveAttribute('type', 'password')
  },
}
