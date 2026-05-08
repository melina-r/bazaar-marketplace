/**
 * Contrato común de listados paginados del BFF/gateway: array raíz u objeto envelope con una sola clave de lista.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Un solo número finito bajo `key` (sin alternativas snake_case / sin “primera clave que sirva”). */
function readOptionalFiniteNumber(record: Record<string, unknown>, key: string): number | undefined {
  const v = record[key]
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}

/**
 * Una “página” de listado ya normalizada para la UI: filas más metadatos de paginación.
 *
 * Envelope: `{ [listPropertyKey]: TRow[], total?, page?, pageSize? }` (nombres camelCase fijos).
 */
export type BffPaginatedList<TRow> = {
  rows: TRow[]
  total: number
  page: number
  pageSize: number
}

export type BffPaginatedListParserConfig<TRow> = {
  /** Clave única del array en el envelope (ej. `users`, `products`). */
  listPropertyKey: string
  defaultPageSize: number
  parseRow: (item: unknown) => TRow | null
}

function filterMapRows<TRow>(items: unknown[], parseRow: (item: unknown) => TRow | null): TRow[] {
  const rows: TRow[] = []
  for (const item of items) {
    const row = parseRow(item)
    if (row !== null) rows.push(row)
  }
  return rows
}

function parseRootArray<TRow>(
  json: unknown[],
  parseRow: (item: unknown) => TRow | null,
): BffPaginatedList<TRow> {
  const rows = filterMapRows(json, parseRow)
  const total = rows.length
  const pageSize = Math.max(rows.length || 1, 1)
  return { rows, total, page: 1, pageSize }
}

function parseEnvelope<TRow>(
  record: Record<string, unknown>,
  config: BffPaginatedListParserConfig<TRow>,
): BffPaginatedList<TRow> {
  const rawList = record[config.listPropertyKey]
  const rawListArray = Array.isArray(rawList) ? rawList : []
  const rows = filterMapRows(rawListArray, config.parseRow)

  const totalFromServer = readOptionalFiniteNumber(record, 'total')
  let total = totalFromServer ?? rows.length

  const pageFromServer = readOptionalFiniteNumber(record, 'page')
  const page = pageFromServer !== undefined ? Math.max(1, pageFromServer) : 1

  const pageSizeFromServer = readOptionalFiniteNumber(record, 'pageSize')
  const pageSize =
    pageSizeFromServer !== undefined ? Math.max(1, pageSizeFromServer) : config.defaultPageSize

  if (total === 0) total = rows.length

  return { rows, total, page, pageSize }
}

function emptyList<TRow>(defaultPageSize: number): BffPaginatedList<TRow> {
  return { rows: [], total: 0, page: 1, pageSize: defaultPageSize }
}

export function parseBffPaginatedList<TRow>(
  json: unknown,
  config: BffPaginatedListParserConfig<TRow>,
): BffPaginatedList<TRow> {
  if (Array.isArray(json)) return parseRootArray(json, config.parseRow)
  if (isRecord(json)) return parseEnvelope(json, config)
  return emptyList(config.defaultPageSize)
}
