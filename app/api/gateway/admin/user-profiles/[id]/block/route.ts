import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGateway } from '@/app/lib/gateway-bff'

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const upstream = await proxyGateway(
    `/api/admin/user-profiles/${encodeURIComponent(id)}/block`,
    req,
    { method: 'POST' },
  )

  if (upstream) {
    const body = await upstream.text()
    // 204/205/304 no pueden llevar body según el fetch spec; reemplazamos por `null`.
    const status = upstream.status
    const isNullBodyStatus = status === 204 || status === 205 || status === 304
    return new NextResponse(isNullBodyStatus || body.length === 0 ? null : body, {
      status,
      headers:
        !isNullBodyStatus && body.length > 0
          ? { 'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8' }
          : undefined,
    })
  }

  // Sin upstream configurado (entorno local/Storybook): respondemos como el 204 del gateway.
  return new NextResponse(null, { status: 204 })
}
