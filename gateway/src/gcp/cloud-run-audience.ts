/** Audience OIDC para invocar Cloud Run (normalmente el origin de la URL del servicio). */
export function resolveCloudRunAudience(upstreamUrl: string, explicitAudience?: string): string {
  const trimmed = explicitAudience?.trim();
  if (trimmed) {
    return trimmed.replace(/\/$/, '');
  }
  return new URL(upstreamUrl).origin;
}
