/**
 * Convierte un instante enviado por el admin gateway a `Date`.
 *
 * El backend suele mandar ISO 8601 **sin** `Z` ni offset (`2026-05-10T06:20:14.546109`)
 * pero el valor es **UTC**. `new Date(iso)` lo trataría como hora **local** y la conversión
 * a la TZ del cliente queda mal. Si no hay designador de zona, se interpreta como UTC (`…Z`).
 */
export function dateFromGatewayAdminIso(iso: string): Date {
  const s = iso.trim()
  if (!s) return new Date(NaN)

  if (/(?:Z|[+-]\d{2}:\d{2}|[+-]\d{4})$/i.test(s)) {
    return new Date(s)
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/u.test(s)) {
    return new Date(`${s}Z`)
  }

  return new Date(s)
}
