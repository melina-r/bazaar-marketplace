export const MARKETPLACE_CURRENCY = 'USD' as const

export function formatMarketplaceAmount(amount: number, locale: string): string {
  if (!Number.isFinite(amount)) return '—'
  const hasFraction = Math.abs(amount % 1) > 0.001
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: MARKETPLACE_CURRENCY,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(amount)
}
