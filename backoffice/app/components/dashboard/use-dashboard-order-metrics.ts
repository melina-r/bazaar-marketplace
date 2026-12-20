'use client'

import { useMemo } from 'react'

import { useQuery } from '@tanstack/react-query'

import { bffJson } from '@/app/lib/api/bff-json'
import { dashboardAllTimeOrderMetricsParams, dashboardMetricsParams } from '@/app/lib/dashboard-metrics-params'
import {
  parseOrderMetricsGatewayResponse,
  type ParsedOrderMetrics,
} from '@/app/lib/order-metrics-gateway-response'
import { bffAdminOrderMetricsPath } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'

export function useDashboardOrderMetrics() {
  const params = useMemo(() => dashboardMetricsParams(), [])

  return useQuery({
    queryKey: adminQueryKeys.dashboardOrderMetrics(params.startDate, params.endDate, params.interval),
    queryFn: async ({ signal }): Promise<ParsedOrderMetrics | null> =>
      parseOrderMetricsGatewayResponse(await bffJson(bffAdminOrderMetricsPath(params), signal)),
    staleTime: 60_000,
    retry: false,
  })
}

export function useDashboardAllTimeOrderMetrics() {
  const params = useMemo(() => dashboardAllTimeOrderMetricsParams(), [])

  return useQuery({
    queryKey: adminQueryKeys.dashboardOrderMetricsAllTime(params.startDate, params.endDate, params.interval),
    queryFn: async ({ signal }): Promise<ParsedOrderMetrics | null> =>
      parseOrderMetricsGatewayResponse(await bffJson(bffAdminOrderMetricsPath(params), signal)),
    staleTime: 60_000,
    retry: false,
  })
}
