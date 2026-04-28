import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { http, HttpResponse } from 'msw'
import { useEffect, useState } from 'react'
import { expect, fn, within } from 'storybook/test'

import {
  apiFetch,
  setTokenProvider,
  setUnauthorizedHandler,
  type UnauthorizedReason,
} from '@/app/lib/api/fetch'

type HarnessProps = {
  url: string
  onUnauthorized?: (reason: UnauthorizedReason) => void
}

/**
 * Sondea `apiFetch` y publica el status devuelto + cualquier reason que dispare
 * el handler de no-autorizado, para que el play pueda chequearlos.
 */
function ApiFetchHarness({ url, onUnauthorized }: HarnessProps) {
  const [status, setStatus] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setTokenProvider(async () => null)
    setUnauthorizedHandler(onUnauthorized ?? null)
    apiFetch(url)
      .then((res) => setStatus(res.status))
      .catch((err) => setError(String(err)))
    return () => {
      setUnauthorizedHandler(null)
      setTokenProvider(null)
    }
  }, [url, onUnauthorized])

  return (
    <div>
      {status !== null ? <span data-testid="status">{status}</span> : null}
      {error !== null ? <span data-testid="error">{error}</span> : null}
    </div>
  )
}

const meta = {
  title: 'Bazaar/Auth/apiFetch',
  component: ApiFetchHarness,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ApiFetchHarness>

export default meta
type Story = StoryObj<typeof meta>

export const RespuestaOk: Story = {
  args: { url: '/api/admin/ping', onUnauthorized: fn() },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/admin/ping', () => HttpResponse.json({ ok: true })),
      ],
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const status = await canvas.findByTestId('status', {}, { timeout: 4000 })
    await expect(status).toHaveTextContent('200')
    await expect(args.onUnauthorized).not.toHaveBeenCalled()
  },
}

export const NoAutenticadoDispara401: Story = {
  args: { url: '/api/admin/ping', onUnauthorized: fn() },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/admin/ping', () => new HttpResponse(null, { status: 401 })),
      ],
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const status = await canvas.findByTestId('status', {}, { timeout: 4000 })
    await expect(status).toHaveTextContent('401')
    await expect(args.onUnauthorized).toHaveBeenCalledWith('unauthenticated')
  },
}

export const ProhibidoDispara403: Story = {
  args: { url: '/api/admin/ping', onUnauthorized: fn() },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/admin/ping', () => new HttpResponse(null, { status: 403 })),
      ],
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const status = await canvas.findByTestId('status', {}, { timeout: 4000 })
    await expect(status).toHaveTextContent('403')
    await expect(args.onUnauthorized).toHaveBeenCalledWith('forbidden')
  },
}

export const SinHandlerNoTira: Story = {
  args: { url: '/api/admin/ping' },
  parameters: {
    msw: {
      handlers: [
        http.get('/api/admin/ping', () => new HttpResponse(null, { status: 401 })),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const status = await canvas.findByTestId('status', {}, { timeout: 4000 })
    await expect(status).toHaveTextContent('401')
    await expect(canvas.queryByTestId('error')).not.toBeInTheDocument()
  },
}
