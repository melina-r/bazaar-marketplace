import type { components } from '@/app/lib/gateway/openapi-types'

/** Fixture alineado a `OrderMetricsResponseDto` para desarrollo sin gateway. */
export const adminOrderMetricsFixture: components['schemas']['OrderMetricsResponseDto'] = {
  totalOrdersOverall: 526,
  ordersByStatus: {
    pending: 48,
    paid: 132,
    shipped: 96,
    delivered: 224,
    cancelled: 26,
  },
  ordersByInterval: {
    '2025-05-06T00:00:00.000Z': 18,
    '2025-05-07T00:00:00.000Z': 24,
    '2025-05-08T00:00:00.000Z': 15,
    '2025-05-09T00:00:00.000Z': 31,
    '2025-05-10T00:00:00.000Z': 22,
    '2025-05-11T00:00:00.000Z': 28,
    '2025-05-12T00:00:00.000Z': 20,
  },
  amountTransactedByInterval: {
    '2025-05-06T00:00:00.000Z': 12500.5,
    '2025-05-07T00:00:00.000Z': 18200,
    '2025-05-08T00:00:00.000Z': 9400,
    '2025-05-09T00:00:00.000Z': 22100.75,
    '2025-05-10T00:00:00.000Z': 15800,
    '2025-05-11T00:00:00.000Z': 19650,
    '2025-05-12T00:00:00.000Z': 14300,
  },
}
