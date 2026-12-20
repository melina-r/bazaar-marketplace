export const BAZAAR_PAYMENTS_UPSTREAM = {
  forwardWebhook: { method: 'post', path: '/payments/events' },
} as const;

export type BazaarPaymentsUpstreamOperation =
  (typeof BAZAAR_PAYMENTS_UPSTREAM)[keyof typeof BAZAAR_PAYMENTS_UPSTREAM];
