import { NextRequest, NextResponse } from 'next/server'
import { block_user_in_firebase } from '../common/firebase_block';
import { block_profile, unblock_profile } from '../common/profile_block';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string, uid: string }> }) {
  const { id } = await ctx.params
  const uid = new URL(req.url).searchParams.get('userId');

  // Profile block
  const blockProfileResult = await block_profile(id, req)
  if (blockProfileResult.status !== 200 && blockProfileResult.status !== 204) {
    console.error(`Failed to block profile ${id} via gateway; status: ${blockProfileResult.status}`);
    return blockProfileResult;
  }

  // Firebase block  
  if (uid) {
    try {
      await block_user_in_firebase(uid)
    } catch (error) {
      console.error('Error blocking user in Firebase:', error);

      unblock_profile(id, req).then(() => {
        console.log(`Successfully unblocked profile ${id} after Firebase block failure.`);
      }).catch((unblockError) => {
        console.error(`Failed to unblock profile ${id} after Firebase block failure:`, unblockError);
      });

      return new NextResponse(JSON.stringify({ error: 'Failed to block user in Firebase' }), {
        status: 500,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      })

    }
  }

  return blockProfileResult
}
