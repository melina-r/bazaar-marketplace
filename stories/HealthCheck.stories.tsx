import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'
import { http, HttpResponse } from 'msw'

import { HealthCheck } from './HealthCheck'

const meta = {
  title: 'Example/HealthCheck (MSW)',
  component: HealthCheck,
} satisfies Meta<typeof HealthCheck>

export default meta
type Story = StoryObj<typeof meta>

export const Ok: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/health', () =>
          HttpResponse.json({ status: 'ok' }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/Estado del gateway:\s*ok/i),
    ).toBeInTheDocument()
  },
}

export const ServerError: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/gateway/health', () =>
          HttpResponse.json({ message: 'Service unavailable' }, { status: 503 }),
        ),
      ],
    },
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole('alert')
    await expect(alert).toHaveTextContent(/503/)
  },
}
