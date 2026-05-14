/**
 * Páginas visibles en el paginador: no adelanta más allá de `página actual + 1`
 * mientras la respuesta llena el `pageSize` (hay posible siguiente tanda). Si la
 * página llega incompleta, no ofrece páginas posteriores. Se acota al techo que
 * da `serverTotalRows` / `pageSize`.
 */
export function directoryPaginationPageCount(params: {
  serverTotalRows: number
  pageSize: number
  currentPage: number
  rowCountOnPage: number
}): number {
  const { serverTotalRows, pageSize, currentPage, rowCountOnPage } = params
  const ps = Math.max(1, pageSize)
  const byServer = Math.max(1, Math.ceil(Math.max(0, serverTotalRows) / ps))
  const byResponse =
    rowCountOnPage < ps ? Math.max(1, currentPage) : Math.max(1, currentPage + 1)
  return Math.min(byServer, byResponse)
}
