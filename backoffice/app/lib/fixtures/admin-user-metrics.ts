import type { components } from '@/app/lib/gateway/openapi-types'

/** Fixture alineado a `UserMetricsResponseDto` para desarrollo sin gateway. */
export const adminUserMetricsFixture: components['schemas']['UserMetricsResponseDto'] = {
  total_users_overall: 1284,
  total_users_by_interval: {
    '2025-05-06T00:00:00.000Z': 12,
    '2025-05-07T00:00:00.000Z': 18,
    '2025-05-08T00:00:00.000Z': 9,
    '2025-05-09T00:00:00.000Z': 22,
    '2025-05-10T00:00:00.000Z': 15,
    '2025-05-11T00:00:00.000Z': 27,
    '2025-05-12T00:00:00.000Z': 19,
  },
}
