import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGateway } from '@/app/lib/gateway-bff'

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const sellerId = id.trim()
  if (!sellerId) {
    return NextResponse.json({ error: 'seller id requerido' }, { status: 400 })
  }

  const upstream = await proxyGateway(`/api/admin/sellers/${encodeURIComponent(sellerId)}/activate`, req, {
    method: 'POST',
  })
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body || null, {
      status: upstream.status,
      headers: upstream.headers.get('content-type')
        ? { 'content-type': upstream.headers.get('content-type')! }
        : undefined,
    })
  }

  return new NextResponse(null, { status: 204 })
}
