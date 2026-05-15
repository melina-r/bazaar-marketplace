import { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { proxyGateway, proxyGatewayGet } from '@/app/lib/gateway-bff'
import { getAdminAuth } from '@/app/lib/firebase/admin'
import { block_profile, unblock_profile } from '../common/profile_block'

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params

  // Profile unblock
  const profileResult = unblock_profile(id, req)
  if ((await profileResult).status !== 200 && (await profileResult).status !== 204) {
    console.error(`Failed to unblock profile ${id} via gateway; status: ${(await profileResult).status}`);
    return profileResult;
  }

  // Firebase unblock
  const uid = new URL(req.url).searchParams.get('userId');
  if (uid) {
    try {
      await getAdminAuth()
      .updateUser(uid, {
        disabled: false,
      })
    } catch (error) {
      console.error('Error unblocking user in Firebase:', error);

      block_profile(id, req).then(() => {
        console.log(`Successfully blocked profile ${id} after Firebase unblock failure.`);
      }).catch((blockError) => {
        console.error(`Failed to block profile ${id} after Firebase unblock failure:`, blockError);
      });
      
      return new NextResponse(JSON.stringify({ error: 'Failed to unblock user in Firebase' }), {
        status: 500,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      })
    }
  }

  return profileResult
}
