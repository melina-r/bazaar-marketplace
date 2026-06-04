'use client'

import { useQuery } from '@tanstack/react-query'

import type {
  OrderDetailData,
  OrderHistoryEvent,
} from '@/app/components/order-detail/order-detail-types'
import { bffFetch } from '@/app/lib/api/fetch'
import {
  parseOrderDetailGatewayResponse,
  parseOrderHistoryGatewayResponse,
} from '@/app/lib/orders/order-detail-gateway-response'
import { bffAdminOrderDetailPath, bffAdminOrderHistoryPath } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

async function loadOrderDetail(orderId: string): Promise<OrderDetailData> {
  const res = await bffFetch(bffAdminOrderDetailPath(orderId), { cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const order = parseOrderDetailGatewayResponse((await res.json()) as unknown)
  if (!order) throw new Error('order-detail-parse-failed')
  return order
}

async function loadOrderHistory(orderId: string): Promise<OrderHistoryEvent[]> {
  const res = await bffFetch(bffAdminOrderHistoryPath(orderId), { cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return parseOrderHistoryGatewayResponse((await res.json()) as unknown)
}

export type UseOrderDetailResult = {
  order?: OrderDetailData
  events: OrderHistoryEvent[]
  loading: boolean
  error: boolean
  refetch: () => void
}

/** Detalle + historial de una orden del backoffice (BFF + React Query). */
export function useOrderDetail(orderId: string): UseOrderDetailResult {
  const id = orderId.trim()
  const enabled = id.length > 0

  const detailQuery = useQuery({
    queryKey: adminQueryKeys.orderDetail(id),
    queryFn: () => loadOrderDetail(id),
    enabled,
    retry: false,
  })

  const historyQuery = useQuery({
    queryKey: adminQueryKeys.orderHistory(id),
    queryFn: () => loadOrderHistory(id),
    enabled,
    retry: false,
  })

  return {
    order: detailQuery.data,
    events: historyQuery.data ?? [],
    loading: detailQuery.isPending,
    error: detailQuery.isError,
    refetch: () => {
      void detailQuery.refetch()
      void historyQuery.refetch()
    },
  }
}
