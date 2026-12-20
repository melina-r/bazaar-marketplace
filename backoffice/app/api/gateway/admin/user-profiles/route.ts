import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { adminUserProfilesListFixture } from '@/app/lib/fixtures/admin-user-profiles-list'
import { proxyGatewayGet } from '@/app/lib/gateway-bff'

export async function GET(req: NextRequest) {
  const upstream = await proxyGatewayGet('/api/admin/user-profiles', req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  return NextResponse.json(adminUserProfilesListFixture, { status: 200 })
}

