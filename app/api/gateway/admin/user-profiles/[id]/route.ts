import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { adminUserProfilesListFixture } from '@/app/lib/fixtures/admin-user-profiles-list'
import { proxyGatewayGet } from '@/app/lib/gateway-bff'

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const upstream = await proxyGatewayGet(`/api/user-profiles/${encodeURIComponent(id)}`, req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  const profile = adminUserProfilesListFixture.data.find(
    (item) => String(item.id) === id || ('userId' in item && item.userId === id),
  )
  if (!profile) {
    return NextResponse.json({ title: 'Not Found', status: 404, detail: 'User profile not found' }, { status: 404 })
  }

  return NextResponse.json({ data: profile })
}
