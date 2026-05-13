import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGateway } from '@/app/lib/gateway-bff'
import { getFirebaseAuth } from '@/app/lib/firebase/client'

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params

  // Firebase unblock
  const upstream_profile = await proxyGateway(
    `/api/user-profiles/${encodeURIComponent(id)}`,
    req,
    { method: 'GET' },
  )

  if (!upstream_profile) {
    return new NextResponse(JSON.stringify({ error: 'User profile not found' }), {
      status: 404,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }

  const profile_body = await upstream_profile.json()
  const user_block_uid = profile_body.user_id

  try {
    getFirebaseAuth()
    .updateUser(user_block_uid, {
      disabled: false,
    })
  } catch (error) {
    console.error('Error enabling user in Firebase:', error);
    return new NextResponse(JSON.stringify({ error: 'Failed to enable user in Firebase' }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }
  console.log(`User with UID ${user_block_uid} has been enabled in Firebase.`);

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
