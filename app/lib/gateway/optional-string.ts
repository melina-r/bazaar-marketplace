/** String opcional del JSON: vacío o solo espacios → `undefined`. */
export function optionalTrimmed(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const t = value.trim()
  return t === '' ? undefined : t
}
