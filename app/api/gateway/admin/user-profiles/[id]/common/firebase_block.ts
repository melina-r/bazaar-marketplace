import { getAdminAuth } from '@/app/lib/firebase/admin';

export async function block_user_in_firebase(uid: string): Promise<void> {
  try {
    await getAdminAuth()
    .updateUser(uid, {
      disabled: true,
    })
  } catch (error) {
    throw new Error('Failed to disable user in Firebase')
  }

  try {
    await getAdminAuth()
    .revokeRefreshTokens(uid)
  } catch (error) {
    throw new Error('Failed to revoke user tokens in Firebase')
  }
}

export async function unblock_user_in_firebase(uid: string): Promise<void> {
  try {
    await getAdminAuth()
    .updateUser(uid, {
      disabled: false,
    })
  } catch (error) {
    throw new Error('Failed to enable user in Firebase')
  }
}