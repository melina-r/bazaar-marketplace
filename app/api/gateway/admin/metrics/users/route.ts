import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { adminUserMetricsFixture } from '@/app/lib/fixtures/admin-user-metrics'
import { proxyGatewayGet } from '@/app/lib/gateway-bff'

export async function GET(req: NextRequest) {
  const upstream = await proxyGatewayGet('/api/admin/metrics/users', req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  return NextResponse.json(adminUserMetricsFixture, { status: 200 })
}
