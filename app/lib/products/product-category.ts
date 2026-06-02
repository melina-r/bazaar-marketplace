export const PRODUCT_CATEGORY_KEYS = [
  'electronics',
  'fashion',
  'home',
  'books',
  'toys',
  'sports',
  'beauty',
  'automotive',
  'other',
] as const

export type ProductCategoryKey = (typeof PRODUCT_CATEGORY_KEYS)[number]

export function isProductCategoryKey(value: unknown): value is ProductCategoryKey {
  return typeof value === 'string' && (PRODUCT_CATEGORY_KEYS as readonly string[]).includes(value)
}
