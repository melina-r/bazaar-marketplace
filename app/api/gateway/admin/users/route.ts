import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { adminUsersListFixture } from '@/app/lib/fixtures/admin-users-list'
import { proxyGateway, proxyGatewayGet } from '@/app/lib/gateway-bff'
import {
  createAdminUserRequestSchema,
  createAdminUserResponseSchema,
} from '@/app/lib/gateway/admin-users-dto'

export async function GET(req: NextRequest) {
  const upstream = await proxyGatewayGet('/api/admin/users', req)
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

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null)
  const parsed = createAdminUserRequestSchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const upstream = await proxyGateway('/api/admin/users', req, {
    method: 'POST',
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(parsed.data),
  })

  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  // Desarrollo sin gateway real: simular 201 con eco del uid para no bloquear UI.
  const fallback = createAdminUserResponseSchema.safeParse({ uid: parsed.data.uid })
  return NextResponse.json(fallback.success ? fallback.data : { uid: parsed.data.uid }, { status: 201 })
}
