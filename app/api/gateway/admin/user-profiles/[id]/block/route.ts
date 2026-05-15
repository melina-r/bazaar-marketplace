import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGateway, proxyGatewayGet } from '@/app/lib/gateway-bff'
import { getAdminAuth } from '@/app/lib/firebase/admin';
import { BFF_ADMIN_USER_PROFILES_LIST } from '@/app/lib/query/bff-paths';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string, uid: string }> }) {
  const { id } = await ctx.params

  const { searchParams } = new URL(req.url)
  const uid = searchParams.get('userId') 

  console.log('Received request for profile:', id, 'with Firebase UID:', uid)

  if (!uid) {
    return new NextResponse(JSON.stringify({ error: 'Missing userId parameter' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }

  // Firebase block
  try {
    await getAdminAuth()
    .updateUser(uid, {
      disabled: true,
    })
  } catch (error) {
    console.error(`Error disabling user in Firebase for ID ${id}:`, error);
    return new NextResponse(JSON.stringify({ error: 'Failed to disable user in Firebase' }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }

  try {
    await getAdminAuth()
    .revokeRefreshTokens(uid)
  } catch (error) {
    console.error(`Error revoking user tokens in Firebase for ID ${id}:`, error);
    return new NextResponse(JSON.stringify({ error: 'Failed to revoke user tokens in Firebase' }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }
  console.log(`User with UID ${uid} has been disabled in Firebase and their tokens revoked.`);

  // Profile block
  const upstream = await proxyGateway(
    `/api/admin/user-profiles/${encodeURIComponent(id)}/block`,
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

  // Sin upstream configurado (entorno local/Storybook): respondemos como el 204 del gateway.
  return new NextResponse(null, { status: 204 })
}
