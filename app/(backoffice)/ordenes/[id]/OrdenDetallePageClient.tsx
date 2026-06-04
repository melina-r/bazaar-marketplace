'use client'

import { useRouter } from 'next/navigation'

import Box from '@mui/material/Box'

import { OrderDetailView } from '@/app/components/order-detail/OrderDetailView'
import { useOrderDetail } from '@/app/lib/query/use-admin-order-detail'

export type OrdenDetallePageClientProps = {
  orderId: string
}

export function OrdenDetallePageClient({ orderId }: OrdenDetallePageClientProps) {
  const router = useRouter()
  const { order, events, loading, error } = useOrderDetail(orderId)

  return (
    <Box sx={{ flex: 1, overflow: 'auto', px: { xs: 2, sm: 3 }, pb: 6, width: '100%' }}>
      <OrderDetailView
        order={order}
        events={events}
        loading={loading}
        error={error}
        onBack={() => router.push('/ordenes')}
      />
    </Box>
  )
}
