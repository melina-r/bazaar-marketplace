import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import { ConnectionErrorPanel } from '@/app/components/ConnectionErrorPanel'

const meta = {
  title: 'Bazaar/ConnectionErrorPanel',
  component: ConnectionErrorPanel,
  parameters: {
    layout: 'padded',
  },
  args: {
    onRetry: fn(),
    systemStatusHref: '#',
  },
} satisfies Meta<typeof ConnectionErrorPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const alert = await canvas.findByRole('alert')
    await expect(alert).toHaveTextContent(/error de conexión/i)
    await expect(alert).toHaveTextContent(/no pudimos cargar los datos/i)
    await expect(canvas.getByRole('button', { name: /^reintentar$/i })).toBeInTheDocument()
    await expect(canvas.getByRole('link', { name: /ver estado del sistema/i })).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: /^reintentar$/i }))
    await expect(args.onRetry).toHaveBeenCalled()
  },
}

export const ConDetalleTecnico: Story = {
  args: {
    technicalDetail: 'HTTP 503 — Service unavailable',
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole('alert')
    await expect(alert).toHaveTextContent(/503/)
  },
}
