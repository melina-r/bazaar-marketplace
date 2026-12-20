import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { GATEWAY_ADMIN_AUTHENTICATE_PATH, proxyGatewayGet } from '@/app/lib/gateway-bff'

/**
 * Valida la sesión Firebase contra el gateway (Bearer). Misma base que `BAZAAR_GATEWAY_BASE_URL`.
 */
export async function GET(req: NextRequest) {
  const upstream = await proxyGatewayGet(GATEWAY_ADMIN_AUTHENTICATE_PATH, req)
  if (upstream) {
    const status = upstream.status
    // 204/205 no deben llevar cuerpo; forzar Content-Type con body vacío rompe RFC y a veces el fetch del cliente.
    if (status === 204 || status === 205) {
      return NextResponse.json({ ok: true }, { status: 200 })
    }

    const body = await upstream.text()
    if (status >= 200 && status < 300 && body.trim() === '') {
      return NextResponse.json({ ok: true }, { status: 200 })
    }

    return new NextResponse(body, {
      status,
      headers: {
        'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      },
    })
  }

  if (process.env.NODE_ENV === 'development') {
    return NextResponse.json(
      {
        ok: true,
        note: 'Sin BAZAAR_GATEWAY_BASE_URL: se omite la verificación contra el gateway (solo desarrollo).',
      },
      { status: 200 },
    )
  }

  return NextResponse.json(
    { error: 'Configurá BAZAAR_GATEWAY_BASE_URL en el servicio (p. ej. Cloud Run) para validar administradores.' },
    { status: 503 },
  )
}
