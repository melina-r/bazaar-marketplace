export const BAZAAR_PROFILES_UPSTREAM = {
  livez: { method: 'get', path: '/livez' },
  readyz: { method: 'get', path: '/readyz' },
  createUserProfile: { method: 'post', path: '/user-profiles' },
  getMyUserProfile: { method: 'get', path: '/user-profiles/me' },
  getUsernameByProfileId: { method: 'get', path: '/user-profiles/{user_profile_id}/username' },
  getUserProfileById: { method: 'get', path: '/user-profiles/{user_profile_id}' },
  updateUserProfileById: { method: 'put', path: '/user-profiles/{user_profile_id}' },
  adminGetUserProfiles: { method: 'get', path: '/admin/user-profiles' },
  adminBlockUserProfile: { method: 'post', path: '/admin/user-profiles/{user_profile_id}/block' },
  adminActivateUserProfile: {
    method: 'post',
    path: '/admin/user-profiles/{user_profile_id}/activate',
  },
  getUserMetrics: { method: 'get', path: '/metrics/users' },
} as const;

export type BazaarProfilesUpstreamOperation =
  (typeof BAZAAR_PROFILES_UPSTREAM)[keyof typeof BAZAAR_PROFILES_UPSTREAM];
