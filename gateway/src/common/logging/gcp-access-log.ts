import type { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';

/**
 * Header que envía la infra de Google (p. ej. detrás de Cloud Run) para correlacionar
 * la petición con Cloud Trace. Nosotros lo reenviamos al JSON de log.
 */
const GOOGLE_CLOUD_TRACE_CONTEXT_HEADER = 'x-cloud-trace-context';

/**
 * Nombre del campo que Cloud Logging interpreta para enlazar la entrada con una traza.
 * @see https://cloud.google.com/logging/docs/reference/v2/rest/v2/LogEntry
 */
export const GCP_LOG_TRACE_FIELD = 'logging.googleapis.com/trace' as const;

export type GcpLogSeverity = 'ERROR' | 'WARNING' | 'INFO';

/**
 * Fragmento del objeto `httpRequest` de una LogEntry de GCP.
 * Documentación: campos que Cloud Logging puede mostrar de forma especial.
 */
export interface GcpHttpRequestLogPayload {
  readonly requestMethod: string;
  readonly requestUrl: string;
  readonly status: number;
  readonly latency: string;
  readonly protocol: string;
  readonly userAgent?: string;
  readonly remoteIp?: string;
}

/** Usuario que el gateway adjunta al Request tras Firebase (si hubo auth). */
type GatewayAuthenticatedUser = Readonly<{
  uid?: string;
  role?: string;
}>;

/** Request de Express enriquecido por guards del gateway (auth + perfil). */
type GatewayEnrichedRequest = Request &
  Readonly<{
    user?: GatewayAuthenticatedUser;
    profileId?: number;
  }>;

/**
 * Una fila de log de “acceso HTTP” lista para serializar a JSON y mandar a stdout.
 * Cloud Run / Cloud Logging suelen indexar cada clave como campo filtrable.
 */
export interface GcpHttpAccessLogEntry {
  severity: GcpLogSeverity;
  message: string;
  requestId: string;
  httpRequest: GcpHttpRequestLogPayload;
  path: string;
  originalUrl: string;
  requestContentLength?: string;
  responseContentLength?: string;
  userId?: string;
  userRole?: string;
  userProfileId?: number;
  referer?: string;
  requestBodySample?: string;
  [GCP_LOG_TRACE_FIELD]?: string;
}

type OptionalUserIdentityInAccessLog = Partial<
  Pick<GcpHttpAccessLogEntry, 'userId' | 'userRole' | 'userProfileId'>
>;

/**
 * Entrada para construir el log: todo lo que necesitamos después de procesar la petición.
 */
export interface BuildGcpHttpAccessEntryParams {
  /** Request ya recorrido por la app (middleware corre al inicio; al `finish` ya corrieron guards). */
  incomingExpressRequest: Request;
  /** Código HTTP final que se envió al cliente. */
  responseStatusCode: number;
  /** Tiempo total de la petición en milisegundos (desde que entró al gateway hasta `finish`). */
  elapsedMilliseconds: number;
  /** ID de correlación (header `X-Request-Id` o uno generado). */
  correlationRequestId: string;
  /** ID del proyecto GCP; sirve para armar el recurso de traza. Suele venir de env en Cloud Run. */
  googleCloudProjectId?: string;
}

/**
 * Indica si debemos emitir logs de acceso como JSON (recomendado en Cloud Run).
 * Prioridad: `LOG_STRUCTURED` explícito; si no, detectamos Cloud Run con `K_SERVICE`.
 */
export function shouldUseStructuredLogging(config: ConfigService): boolean {
  const explicitStructuredFlag = config.get<string>('LOG_STRUCTURED');
  if (explicitStructuredFlag === 'true') {
    return true;
  }
  if (explicitStructuredFlag === 'false') {
    return false;
  }
  return Boolean(process.env.K_SERVICE);
}

/**
 * Construye el valor del campo `logging.googleapis.com/trace` a partir del header de GCP
 * y del ID de proyecto. Si falta alguno, no hay traza enlazable.
 */
export function buildGoogleCloudTraceResourceString(
  traceContextHeaderValue: string | undefined,
  googleCloudProjectId: string | undefined,
): string | undefined {
  if (!traceContextHeaderValue?.trim() || !googleCloudProjectId?.trim()) {
    return undefined;
  }
  const traceIdFromHeader = traceContextHeaderValue.split('/')[0]?.trim();
  if (!traceIdFromHeader) {
    return undefined;
  }
  return `projects/${googleCloudProjectId}/traces/${traceIdFromHeader}`;
}

function mapHttpStatusToGoogleCloudSeverity(httpStatusCode: number): GcpLogSeverity {
  if (httpStatusCode >= 500) {
    return 'ERROR';
  }
  if (httpStatusCode >= 400) {
    return 'WARNING';
  }
  return 'INFO';
}

/**
 * Latencia en el formato de string que espera el tipo HttpRequest de LogEntry (segundos con sufijo `s`).
 */
function formatElapsedTimeForGoogleHttpRequest(elapsedMilliseconds: number): string {
  const seconds = elapsedMilliseconds / 1000;
  return `${seconds.toFixed(6)}s`;
}

/**
 * Mejor esfuerzo: IP del cliente detrás de proxy (Cloud Run / balanceadores suelen mandar `X-Forwarded-For`).
 */
function resolveClientIpForAccessLog(incomingRequest: Request): string | undefined {
  const forwardedForHeader = incomingRequest.get('x-forwarded-for');
  const firstForwardedClientIp = forwardedForHeader?.split(',')[0]?.trim();
  if (firstForwardedClientIp) {
    return firstForwardedClientIp;
  }
  return incomingRequest.socket.remoteAddress ?? undefined;
}

/**
 * URL absoluta que el usuario llamó (host + path + query), útil en dashboards de GCP.
 */
function resolveAbsoluteRequestUrl(incomingRequest: Request): string {
  const forwardedProtocol = incomingRequest.get('x-forwarded-proto');
  const applicationLayerProtocol = forwardedProtocol ?? incomingRequest.protocol;
  const hostHeader = incomingRequest.get('host') ?? '';

  if (hostHeader.length === 0) {
    return incomingRequest.originalUrl;
  }

  return `${applicationLayerProtocol}://${hostHeader}${incomingRequest.originalUrl}`;
}

function castToGatewayEnrichedRequest(incomingRequest: Request): GatewayEnrichedRequest {
  return incomingRequest as GatewayEnrichedRequest;
}

/**
 * Campos opcionales de identidad que solo tienen sentido si la ruta pasó por auth / perfil.
 */
function buildOptionalUserIdentityFields(
  gatewayRequest: GatewayEnrichedRequest,
): OptionalUserIdentityInAccessLog {
  const optionalFields: OptionalUserIdentityInAccessLog = {};

  const authenticatedUser = gatewayRequest.user;
  if (authenticatedUser?.uid) {
    optionalFields.userId = authenticatedUser.uid;
  }
  if (authenticatedUser?.role !== undefined && authenticatedUser.role !== '') {
    optionalFields.userRole = authenticatedUser.role;
  }
  if (gatewayRequest.profileId !== undefined) {
    optionalFields.userProfileId = gatewayRequest.profileId;
  }

  return optionalFields;
}

function buildHttpRequestPayloadForGoogleCloud(
  incomingRequest: Request,
  responseStatusCode: number,
  elapsedMilliseconds: number,
): GcpHttpRequestLogPayload {
  const forwardedProtocol = incomingRequest.get('x-forwarded-proto');
  const applicationLayerProtocol = forwardedProtocol ?? incomingRequest.protocol;

  return {
    requestMethod: incomingRequest.method,
    requestUrl: resolveAbsoluteRequestUrl(incomingRequest),
    status: responseStatusCode,
    userAgent: incomingRequest.get('user-agent') ?? undefined,
    remoteIp: resolveClientIpForAccessLog(incomingRequest),
    latency: formatElapsedTimeForGoogleHttpRequest(elapsedMilliseconds),
    protocol: applicationLayerProtocol.toUpperCase(),
  };
}

/**
 * Arma el objeto que luego serializamos a una línea JSON (log estructurado de acceso HTTP).
 */
export function buildGcpHttpAccessEntry(
  params: BuildGcpHttpAccessEntryParams,
): GcpHttpAccessLogEntry {
  const {
    incomingExpressRequest,
    responseStatusCode,
    elapsedMilliseconds,
    correlationRequestId,
    googleCloudProjectId,
  } = params;

  const gatewayRequest = castToGatewayEnrichedRequest(incomingExpressRequest);

  const traceContextHeader =
    incomingExpressRequest.get(GOOGLE_CLOUD_TRACE_CONTEXT_HEADER) ?? undefined;
  const fullyQualifiedTraceResource = buildGoogleCloudTraceResourceString(
    traceContextHeader,
    googleCloudProjectId,
  );

  const humanReadableSummaryLine = `${incomingExpressRequest.method} ${incomingExpressRequest.originalUrl} ${responseStatusCode} ${elapsedMilliseconds}ms`;

  const optionalRequestContentLength = incomingExpressRequest.get('content-length');
  const optionalRefererHeader = incomingExpressRequest.get('referer');

  const httpRequestSection = buildHttpRequestPayloadForGoogleCloud(
    incomingExpressRequest,
    responseStatusCode,
    elapsedMilliseconds,
  );

  const optionalIdentityFields = buildOptionalUserIdentityFields(gatewayRequest);

  const accessLogEntry: GcpHttpAccessLogEntry = {
    severity: mapHttpStatusToGoogleCloudSeverity(responseStatusCode),
    message: humanReadableSummaryLine,
    requestId: correlationRequestId,
    httpRequest: httpRequestSection,
    path: incomingExpressRequest.path,
    originalUrl: incomingExpressRequest.originalUrl,
    ...(optionalRequestContentLength ? { requestContentLength: optionalRequestContentLength } : {}),
    ...optionalIdentityFields,
    ...(optionalRefererHeader ? { referer: optionalRefererHeader } : {}),
    ...(fullyQualifiedTraceResource ? { [GCP_LOG_TRACE_FIELD]: fullyQualifiedTraceResource } : {}),
  };

  return accessLogEntry;
}

/**
 * Si Express ya conoce el tamaño de la respuesta, lo agregamos al log (útil para depurar payloads grandes).
 */
export function attachResponseContentLength(
  accessLogEntry: GcpHttpAccessLogEntry,
  outgoingExpressResponse: Response,
): void {
  const contentLengthHeader = outgoingExpressResponse.getHeader('content-length');
  if (contentLengthHeader === undefined || contentLengthHeader === '') {
    return;
  }
  const contentLengthAsString = Array.isArray(contentLengthHeader)
    ? contentLengthHeader.join(',')
    : String(contentLengthHeader);
  accessLogEntry.responseContentLength = contentLengthAsString;
}

/**
 * Escribe una línea JSON a stdout (sin colores ANSI): lo que Cloud Run envía a Cloud Logging.
 */
export function writeStructuredAccessLog(accessLogEntry: Readonly<GcpHttpAccessLogEntry>): void {
  const jsonLine = `${JSON.stringify(accessLogEntry)}\n`;
  process.stdout.write(jsonLine);
}
