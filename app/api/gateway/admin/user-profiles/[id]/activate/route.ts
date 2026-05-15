import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGateway, proxyGatewayGet } from '@/app/lib/gateway-bff'
import { getAdminAuth } from '@/app/lib/firebase/admin'

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params

  // Firebase unblock
  const { searchParams } = new URL(req.url)
  const uid = searchParams.get('userId') 

  console.log('Received request for profile:', id, 'with Firebase UID:', uid)

  if (!uid) {
    return new NextResponse(JSON.stringify({ error: 'Missing userId parameter' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }

  try {
    await getAdminAuth()
    .updateUser(uid, {
      disabled: false,
    })
  } catch (error) {
    console.error('Error enabling user in Firebase:', error);
    return new NextResponse(JSON.stringify({ error: 'Failed to enable user in Firebase' }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }
  console.log(`User with UID ${uid} has been enabled in Firebase.`);

  // Profile unblock
  const upstream = await proxyGateway(
    `/api/admin/user-profiles/${encodeURIComponent(id)}/activate`,
    req,
    { method: 'POST' },
  )

  if (upstream) {
    const body = await upstream.text()
    // 204/205/304 no pueden llevar body según el fetch spec; reemplazamos por `null`.
    const status = upstream.status
    const isNullBodyStatus = status === 204 || status === 205 || status === 304
    return new NextResponse(isNullBodyStatus || body.length === 0 ? null : body, {
      status,
      headers:
        !isNullBodyStatus && body.length > 0
          ? { 'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8' }
          : undefined,
    })
  }

  return new NextResponse(null, { status: 204 })
}
