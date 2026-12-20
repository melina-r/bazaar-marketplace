import { proxyGateway } from "@/app/lib/gateway-bff";
import { NextRequest, NextResponse } from "next/server";

export async function block_profile(id: string, req: NextRequest): Promise<NextResponse> {
  const originalUrl = new URL(req.url);

  const gatewayUrl = new URL(originalUrl.href);
  gatewayUrl.searchParams.delete('userId');
  
  const cleanRequest = new NextRequest(gatewayUrl.toString(), {
    method: req.method,
    headers: req.headers,
    body: req.body,
    duplex: 'half', 
  });

  const cleanPath = `/api/admin/user-profiles/${encodeURIComponent(id)}/block`;

  // Profile block
  const upstream = await proxyGateway(
    cleanPath,
    cleanRequest,
    { method: 'POST' },
  )

  if (upstream) {
    const body = await upstream.text()
    const status = upstream.status
    const isNullBodyStatus = status === 204 || status === 205 || status === 304
    return new NextResponse(isNullBodyStatus || body.length === 0 ? null : body, {
      status,
      headers:
        !isNullBodyStatus && body.length > 0
          ? { 'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8' }
          : undefined,
    })
  } else {
    console.log(`No upstream response for blocking profile ${id}; responding with 503.`);
    return new NextResponse(null, { status: 503 })
  }
}

export async function unblock_profile(id: string, req: NextRequest): Promise<NextResponse> {
  const originalUrl = new URL(req.url);

  const gatewayUrl = new URL(originalUrl.href);
  gatewayUrl.searchParams.delete('userId');
  
  const cleanRequest = new NextRequest(gatewayUrl.toString(), {
    method: req.method,
    headers: req.headers,
    body: req.body,
    duplex: 'half', 
  });

  const cleanPath = `/api/admin/user-profiles/${encodeURIComponent(id)}/activate`;

  const upstream = await proxyGateway(
    cleanPath,
    cleanRequest,
    { method: 'POST' },
  )

  if (upstream) {
    const body = await upstream.text()
    const status = upstream.status
    const isNullBodyStatus = status === 204 || status === 205 || status === 304
    return new NextResponse(isNullBodyStatus || body.length === 0 ? null : body, {
      status,
      headers:
        !isNullBodyStatus && body.length > 0 
        ? { 'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8' }
          : undefined,
    })
  } else {
    console.log(`No upstream response for activating profile ${id}; responding with 503.`);
    return new NextResponse(null, { status: 503 })
  }
}
