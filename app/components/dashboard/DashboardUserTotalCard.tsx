'use client'

import GroupRounded from '@mui/icons-material/GroupRounded'

import { DashboardMetricCard } from '@/app/components/dashboard/DashboardMetricCard'
import { useAdminTotal } from '@/app/components/dashboard/use-admin-total'
import { useTranslations } from '@/app/i18n/use-translations'
import { BFF_ADMIN_USER_PROFILES_LIST } from '@/app/lib/query/bff-paths'
import { adminQueryKeys } from '@/app/lib/query/query-keys'
import { parseAdminUserProfilesGatewayResponse } from '@/app/lib/user-profiles-gateway-response'

const listEndpoint = `${BFF_ADMIN_USER_PROFILES_LIST}?page=1&pageSize=1`

export function DashboardUserTotalCard() {
  const { t, intlLocale } = useTranslations()

  const query = useAdminTotal(
    adminQueryKeys.userProfiles(listEndpoint),
    listEndpoint,
    (json) => parseAdminUserProfilesGatewayResponse(json).total,
  )

  const value = query.isSuccess ? query.data.toLocaleString(intlLocale) : query.isPending ? '…' : '—'
  const supportingText = query.isError
    ? t('dashboard.userTotal.loadError')
    : query.isSuccess
      ? t('dashboard.userTotal.supportingText')
      : undefined

  return (
    <DashboardMetricCard
      title={t('dashboard.userTotal.title')}
      value={value}
      supportingText={supportingText}
      icon={<GroupRounded />}
      accent="primary"
    />
  )
}
