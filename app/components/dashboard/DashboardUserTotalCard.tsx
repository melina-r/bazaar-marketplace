'use client'

import { useQuery } from '@tanstack/react-query'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { bffJson } from '@/app/lib/api/bff-json'
import { BFF_ADMIN_USER_PROFILES_LIST } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import { parseAdminUserProfilesGatewayResponse } from '@/app/lib/user-profiles-gateway-response'

const listEndpoint = `${BFF_ADMIN_USER_PROFILES_LIST}?page=1&pageSize=1`

export function DashboardUserTotalCard() {
  const query = useQuery({
    queryKey: adminQueryKeys.userProfiles(listEndpoint),
    queryFn: async ({ signal }) => parseAdminUserProfilesGatewayResponse(await bffJson(listEndpoint, signal)),
    staleTime: 60_000,
  })

  const value =
    query.isSuccess ? query.data.total.toLocaleString('es-AR') : query.isPending ? '…' : '—'

  const supportingText = query.isError
    ? 'No pudimos cargar el total'
    : query.isSuccess
      ? 'Perfiles en el directorio'
      : undefined

  return <DashboardMetricCard title="Usuarios totales" value={value} supportingText={supportingText} />
}
