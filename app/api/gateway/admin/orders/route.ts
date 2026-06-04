import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGatewayGet } from '@/app/lib/gateway-bff'

export async function GET(req: NextRequest) {
  const upstream = await proxyGatewayGet('/api/admin/orders', req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  return NextResponse.json({
    data: [],
    pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0, hasMore: false },
  })
}
