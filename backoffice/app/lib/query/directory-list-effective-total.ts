/**
 * Ajusta el total mostrado cuando el BFF filtra por criterio pero el `total` del envelope
 * sigue siendo el del listado sin filtrar: si la página actual no está llena, no puede haber
 * más resultados en páginas siguientes.
 */
export function effectiveDirectoryTotalForSearchMismatch(params: {
  hasActiveSearch: boolean
  serverTotal: number
  rowCount: number
  page: number
  pageSize: number
}): number {
  const { hasActiveSearch, serverTotal, rowCount, page, pageSize } = params
  if (rowCount === 0) {
    return hasActiveSearch ? 0 : serverTotal
  }
  if (!hasActiveSearch) return serverTotal
  if (rowCount < pageSize) {
    return (page - 1) * pageSize + rowCount
  }
  return Math.max(serverTotal, (page - 1) * pageSize + rowCount)
}
