import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { isSuperAdminClaims } from '@/app/lib/auth/superadmin'

function SuperadminStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/SuperadminClaims',
  component: SuperadminStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof SuperadminStoryShell>

export default meta
type Story = StoryObj<typeof meta>

export const Predicado: Story = {
  play: async () => {
    // Sin claims → false.
    await expect(isSuperAdminClaims(null)).toBe(false)
    await expect(isSuperAdminClaims(undefined)).toBe(false)
    await expect(isSuperAdminClaims({})).toBe(false)

    // Booleanos directos.
    await expect(isSuperAdminClaims({ superadmin: true })).toBe(true)
    await expect(isSuperAdminClaims({ super_admin: true })).toBe(true)
    await expect(isSuperAdminClaims({ isSuperAdmin: true })).toBe(true)
    await expect(isSuperAdminClaims({ superadmin: false })).toBe(false)

    // Rol como string (case-insensitive + trim + variantes).
    await expect(isSuperAdminClaims({ role: 'superadmin' })).toBe(true)
    await expect(isSuperAdminClaims({ role: '  SuperAdmin ' })).toBe(true)
    await expect(isSuperAdminClaims({ adminRole: 'super_admin' })).toBe(true)
    await expect(isSuperAdminClaims({ admin_role: 'super-admin' })).toBe(true)
    await expect(isSuperAdminClaims({ role: 'admin' })).toBe(false)
    await expect(isSuperAdminClaims({ role: 42 })).toBe(false)

    // Lista de roles.
    await expect(isSuperAdminClaims({ roles: ['curator', 'superadmin'] })).toBe(true)
    await expect(isSuperAdminClaims({ roles: ['curator', 'admin'] })).toBe(false)
    await expect(isSuperAdminClaims({ roles: 'superadmin' })).toBe(false)
  },
}
