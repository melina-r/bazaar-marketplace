import type { ProductCategoryKey } from '@/app/lib/products/product-category'

import type { AppMessages } from '@/app/i18n/messages/types'
import type { TranslationKey } from '@/app/i18n/messages/types'
import { translate } from '@/app/i18n/translate'

export function translateProductCategory(messages: AppMessages, key: ProductCategoryKey): string {
  return translate(messages, `products.categories.${key}` as TranslationKey)
}
