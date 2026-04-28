'use client'

import { PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT, ProductsDirectory } from '@/app/components/table/product-table/ProductsDirectory'

export function ProductosPageClient() {
  return (
    <ProductsDirectory
      listEndpoint={PRODUCTS_DIRECTORY_DEFAULT_ENDPOINT}
      onViewProduct={(p) => {
        const href = `/productos/${encodeURIComponent(p.id)}`
        window.location.assign(href)
      }}
    />
  )
}

