export const BAZAAR_NOTIFICATIONS_UPSTREAM = {
  registerDevice: { method: 'post', path: '/devices' },
  unregisterDevice: { method: 'delete', path: '/devices/{push_token}' },
} as const;
