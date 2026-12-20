import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { adminOrderHistoryFixture } from '@/app/lib/fixtures/admin-order-detail'
import { proxyGatewayGet } from '@/app/lib/gateway-bff'

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params

  const upstream = await proxyGatewayGet(`/api/admin/orders/${encodeURIComponent(id)}/history`, req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  return NextResponse.json({ events: adminOrderHistoryFixture })
}
