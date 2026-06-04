/**
 * Agrega un parámetro de versión a una URL para forzar que el navegador re-descargue
 * el recurso (p. ej. una imagen de perfil que cambió pero conserva la misma URL).
 *
 * `version` suele ser `updatedAt`: cambia en cada actualización, así invalida el cache.
 */
export function withCacheBust(url: string | undefined, version: string | undefined): string | undefined {
  if (!url) return url
  const v = version?.trim()
  if (!v) return url
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}v=${encodeURIComponent(v)}`
}
