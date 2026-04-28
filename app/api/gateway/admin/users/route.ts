import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { adminUsersListFixture } from '@/app/lib/fixtures/admin-users-list'
import { proxyGatewayGet } from '@/app/lib/gateway-bff'

export async function GET(req: NextRequest) {
  const upstream = await proxyGatewayGet('/admin/users', req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  return NextResponse.json(adminUsersListFixture)
}
