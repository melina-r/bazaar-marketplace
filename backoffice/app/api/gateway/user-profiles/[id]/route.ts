import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { myProfileFixture } from '@/app/lib/fixtures/my-profile'
import { proxyGateway } from '@/app/lib/gateway-bff'

/** Proxy a `PUT /api/user-profiles/{id}` (multipart: campos de texto + `file` opcional). */
export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const form = await req.formData()

  // Reenviamos el FormData; `fetch` setea el `content-type` multipart con su boundary.
  const upstream = await proxyGateway(`/api/user-profiles/${encodeURIComponent(id)}`, req, {
    method: 'PUT',
    body: form,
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

  // Dev sin gateway: devolvemos el perfil con los campos enviados aplicados (eco).
  const str = (key: string, fallback: string): string => {
    const v = form.get(key)
    return typeof v === 'string' && v.trim() !== '' ? v : fallback
  }
  const base = myProfileFixture.data
  const echoed = {
    ...base,
    username: str('username', 'username' in base ? base.username : ''),
    email: str('email', 'email' in base ? (base.email ?? '') : ''),
    firstName: str('firstName', base.firstName),
    lastName: str('lastName', base.lastName),
    dni: str('dni', 'dni' in base ? base.dni : ''),
    location: str('location', 'location' in base ? base.location : ''),
    updatedAt: new Date().toISOString(),
  }
  return NextResponse.json({ data: echoed })
}
