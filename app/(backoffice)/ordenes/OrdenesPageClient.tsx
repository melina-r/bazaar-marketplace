'use client'

import { useRouter } from 'next/navigation'

import { OrdersDirectory } from '@/app/components/table/order-table/OrdersDirectory'

export function OrdenesPageClient() {
  const router = useRouter()

  return (
    <OrdersDirectory onViewDetail={(orderId) => router.push(`/ordenes/${encodeURIComponent(orderId)}`)} />
  )
}
