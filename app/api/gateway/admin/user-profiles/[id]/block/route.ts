import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGateway } from '@/app/lib/gateway-bff'
import { getAdminAuth } from '@/app/lib/firebase/admin';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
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

  // Firebase block
  try {
    await getAdminAuth()
    .updateUser(user_block_uid, {
      disabled: true,
    })
  } catch (error) {
    console.error('Error disabling user in Firebase:', error);
    return new NextResponse(JSON.stringify({ error: 'Failed to disable user in Firebase' }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }

  try {
    await getAdminAuth()
    .revokeRefreshTokens(user_block_uid)
  } catch (error) {
    console.error('Error revoking user tokens in Firebase:', error);
    return new NextResponse(JSON.stringify({ error: 'Failed to revoke user tokens in Firebase' }), {
      status: 500,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })
  }
  console.log(`User with UID ${user_block_uid} has been disabled in Firebase and their tokens revoked.`);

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
