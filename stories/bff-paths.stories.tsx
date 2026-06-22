import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import {
  BFF_ADMIN_ORDERS_LIST,
  BFF_ADMIN_PRODUCTS_LIST,
  BFF_ADMIN_USER_PROFILES_LIST,
  BFF_ADMIN_USERS_LIST,
  BFF_GATEWAY_HEALTH,
  BFF_USER_PROFILE_ME,
  bffAdminOrderDetailPath,
  bffAdminOrderHistoryPath,
  bffAdminOrderMetricsPath,
  bffAdminProductDetailPath,
  bffAdminProductStatusHistoryPath,
  bffAdminSellerActivatePath,
  bffAdminSellerBlockPath,
  bffAdminTopProductsMetricsPath,
  bffAdminUserMetricsPath,
  bffAdminUserProfileActivatePath,
  bffAdminUserProfileBlockPath,
  bffAdminUserProfileDetailPath,
  bffGatewayAdminReadyzPath,
  bffUserProfileUpdatePath,
} from '@/app/lib/query/bff-paths'

function BffPathsStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/BffPaths',
  component: BffPathsStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof BffPathsStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const RutasAdmin: Story = {
  play: async () => {
    await expect(BFF_ADMIN_USERS_LIST).toBe('/api/gateway/admin/users')
    await expect(BFF_ADMIN_PRODUCTS_LIST).toBe('/api/gateway/admin/products')
    await expect(BFF_ADMIN_USER_PROFILES_LIST).toBe('/api/gateway/admin/user-profiles')
    await expect(BFF_ADMIN_ORDERS_LIST).toBe('/api/gateway/admin/orders')
    await expect(BFF_USER_PROFILE_ME).toBe('/api/gateway/user-profiles/me')
    await expect(BFF_GATEWAY_HEALTH).toBe('/api/gateway/health')

    await expect(bffAdminProductDetailPath('42')).toBe('/api/gateway/admin/products/42')
    await expect(bffAdminProductStatusHistoryPath('42')).toBe('/api/gateway/admin/products/42/status-history')
    await expect(bffUserProfileUpdatePath(7)).toBe('/api/gateway/user-profiles/7')
    await expect(bffAdminUserProfileDetailPath('9')).toBe('/api/gateway/admin/user-profiles/9')
    await expect(bffAdminSellerBlockPath('seller-1')).toBe('/api/gateway/admin/sellers/seller-1/block')
    await expect(bffAdminSellerActivatePath('seller-2')).toBe('/api/gateway/admin/sellers/seller-2/activate')
    await expect(bffAdminUserProfileBlockPath(3, 'uid-1')).toBe(
      '/api/gateway/admin/user-profiles/3/block/?userId=uid-1',
    )
    await expect(bffAdminUserProfileActivatePath(4, 'uid-2')).toBe(
      '/api/gateway/admin/user-profiles/4/activate/?userId=uid-2',
    )
    await expect(bffAdminOrderDetailPath('1024')).toBe('/api/gateway/admin/orders/1024')
    await expect(bffAdminOrderHistoryPath('1024')).toBe('/api/gateway/admin/orders/1024/history')
    await expect(bffGatewayAdminReadyzPath('products')).toBe('/api/gateway/admin/health/products/readyz')

    const metricsParams = {
      startDate: '2025-01-01T00:00:00.000Z',
      endDate: '2025-01-31T23:59:59.999Z',
      interval: 'daily' as const,
    }
    await expect(bffAdminUserMetricsPath(metricsParams)).toContain('/api/gateway/admin/metrics/users?')
    await expect(bffAdminOrderMetricsPath(metricsParams)).toContain('/api/gateway/admin/metrics/orders?')
    await expect(bffAdminTopProductsMetricsPath({ ...metricsParams, page: 2, pageSize: 5 })).toContain(
      'page=2',
    )
  },
}
