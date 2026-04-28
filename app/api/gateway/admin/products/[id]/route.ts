import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { adminProductDetailFixture } from '@/app/lib/fixtures/admin-product-detail'
import { proxyAdminProductDetail } from '@/app/lib/admin-product-detail'

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params

  const upstream = await proxyAdminProductDetail(id, req)
  if (upstream) {
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  return NextResponse.json(adminProductDetailFixture(id))
}

