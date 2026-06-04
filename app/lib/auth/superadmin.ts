/**
 * Determina si los *custom claims* del token de Firebase corresponden a un superadmin.
 *
 * El gateway es la fuente de verdad (el `POST /api/admin/users` es "superadmin only" y
 * responde 403 si no lo es). Este predicado es solo para **UX** (ocultar la sección y
 * la ruta a quienes no son superadmin).
 *
 * NOTA: el nombre/forma del claim depende de lo que setee el backend al promover a un
 * usuario. Se contemplan las convenciones más comunes; ajustar acá si el backend usa otra.
 */
export type FirebaseClaims = Record<string, unknown>

const SUPERADMIN_VALUES = new Set(['superadmin', 'super_admin', 'super-admin'])

function matchesSuperadminString(value: unknown): boolean {
  return typeof value === 'string' && SUPERADMIN_VALUES.has(value.trim().toLowerCase())
}

export function isSuperAdminClaims(claims: FirebaseClaims | null | undefined): boolean {
  if (!claims) return false

  // Booleanos directos: { superadmin: true } / { super_admin: true } / { isSuperAdmin: true }
  if (claims.superadmin === true || claims.super_admin === true || claims.isSuperAdmin === true) {
    return true
  }

  // Rol como string: { role: 'superadmin' } / { adminRole: '...' }
  if (
    matchesSuperadminString(claims.role) ||
    matchesSuperadminString(claims.adminRole) ||
    matchesSuperadminString(claims.admin_role)
  ) {
    return true
  }

  // Lista de roles: { roles: ['superadmin', ...] }
  if (Array.isArray(claims.roles) && claims.roles.some(matchesSuperadminString)) {
    return true
  }

  return false
}
