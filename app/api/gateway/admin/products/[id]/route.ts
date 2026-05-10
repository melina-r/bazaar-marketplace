import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyAdminProductDetail } from '@/app/lib/admin-product-detail'
import {
  adminUpdateProductRequestSchema,
  type AdminUpdateProductRequestParsed,
} from '@/app/lib/admin-product-detail-gateway'
import { adminGatewayProductDetailResponseFixture } from '@/app/lib/fixtures/admin-product-detail'
import { proxyGateway } from '@/app/lib/gateway-bff'

function jsonResponse(body: string, status: number, contentType: string) {
  return new NextResponse(body, {
    status,
    headers: { 'content-type': contentType },
  })
}

function stubAdminProductResponseAfterPut(id: string, body: AdminUpdateProductRequestParsed) {
  const numericId = Number(id)
  const safeId = Number.isFinite(numericId) && numericId > 0 ? numericId : 1
  const now = new Date().toISOString()
  return {
    id: safeId,
    sellerId: 'fixture-seller',
    category: body.category,
    title: body.title,
    description: body.description,
    imageUris: body.imageUris ?? [],
    unitPrice: body.unitPrice,
    stock: body.stock,
    status: body.status,
    adminStatus: body.adminStatus,
    createdAt: now,
    updatedAt: now,
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params

  const upstream = await proxyAdminProductDetail(id, req)
  if (upstream) {
    const body = await upstream.text()
    return jsonResponse(
      body,
      upstream.status,
      upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
    )
  }

  return NextResponse.json(adminGatewayProductDetailResponseFixture(id))
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const rawBody = await req.text()

  const upstream = await proxyGateway(`/api/admin/products/${encodeURIComponent(id)}`, req, {
    method: 'PUT',
    contentType: 'application/json',
    body: rawBody,
  })

  if (upstream) {
    const body = await upstream.text()
    return jsonResponse(
      body,
      upstream.status,
      upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
    )
  }

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(rawBody) as unknown
  } catch {
    return NextResponse.json({ message: 'JSON inválido' }, { status: 400 })
  }

  const parsed = adminUpdateProductRequestSchema.safeParse(parsedJson)
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Body inválido', issues: parsed.error.flatten() },
      { status: 422 },
    )
  }

  return NextResponse.json(stubAdminProductResponseAfterPut(id, parsed.data))
}
