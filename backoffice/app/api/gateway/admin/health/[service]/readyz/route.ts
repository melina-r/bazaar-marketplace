import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGatewayGet } from '@/app/lib/gateway-bff'
import { isDashboardUpstreamServiceId } from '@/app/lib/gateway-upstream-services'

export async function GET(req: NextRequest, ctx: { params: Promise<{ service: string }> }) {
  const { service } = await ctx.params
  if (!isDashboardUpstreamServiceId(service)) {
    return NextResponse.json({ error: 'servicio inválido' }, { status: 400 })
  }

  const upstream = await proxyGatewayGet(`/api/admin/health/${service}/readyz`, req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  return NextResponse.json({ ok: true, fixture: true, service }, { status: 200 })
}
