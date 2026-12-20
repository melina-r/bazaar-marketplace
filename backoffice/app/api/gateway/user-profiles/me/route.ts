import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { myProfileFixture } from '@/app/lib/fixtures/my-profile'
import { proxyGatewayGet } from '@/app/lib/gateway-bff'

/** Proxy a `GET /api/user-profiles/me` (el gateway resuelve el usuario desde el Bearer). */
export async function GET(req: NextRequest) {
  const upstream = await proxyGatewayGet('/api/user-profiles/me', req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  return NextResponse.json(myProfileFixture)
}
