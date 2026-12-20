const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;
const DEFAULT_TIMEOUT_MS = 15000;

let unauthorizedHandler: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: () => void) => {
  unauthorizedHandler = handler;
};

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: BodyInit | Record<string, unknown>;
  authToken?: string;
  timeoutMs?: number;
};

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export class UsernameAlreadyTakenError extends ApiError {
  constructor() {
    super('Username already taken', 409);
    this.name = 'UsernameAlreadyTakenError';
  }
}

// Gateway sometimes loses the upstream `detail` and returns useless placeholders.
const USELESS_DETAILS = new Set([
  'Http Exception', 
  'Internal Server Error',
  'Bad Request',
  'Unauthorized',
  'Forbidden',
  'Not Found', 
  ''
]);

export const getApiErrorMessage = (
  err: unknown,
  fallback: string,
  overrides?: Record<number, string>,
): string => {
  if (err instanceof ApiError) {
    if (overrides && overrides[err.status]) return overrides[err.status];

    const data = err.data;
    if (data && typeof data === 'object') {
      
      if ('error' in data && data.error && typeof data.error === 'object') {
        const nestedError = data.error as any;
        
        if ('message' in nestedError && typeof nestedError.message === 'string') {
          const msg = nestedError.message.trim();
          if (!USELESS_DETAILS.has(msg)) return msg;
        }
        
        if ('message' in nestedError && Array.isArray(nestedError.message)) {
          const messages = nestedError.message;
          if (messages.length > 0 && typeof messages[0] === 'string') {
            return messages.join(', ');
          }
        }
      }

      if ('message' in data && typeof (data as any).message === 'string') {
        const msg = (data as any).message.trim();
        if (!USELESS_DETAILS.has(msg)) return msg;
      }
      
      if ('message' in data && Array.isArray((data as any).message)) {
        const messages = (data as any).message;
        if (messages.length > 0 && typeof messages[0] === 'string') {
          return messages.join(', ');
        }
      }

      // 3. Keep old fallbacks just in case other microservices vary
      if ('detail' in data && typeof (data as any).detail === 'string') {
        const detail = (data as any).detail.trim();
        if (!USELESS_DETAILS.has(detail)) return detail;
      }
    }

    switch (err.status) {
      case 400: return 'The request contains invalid data.';
      case 401: return 'Your session has expired. Please log in again.';
      case 403: return 'You do not have permission to perform this action.';
      case 404: return 'The requested resource could not be found.';
      case 409: return 'A record with this information already exists.';
      case 422: return 'The provided data could not be processed.';
      case 500: return 'An internal server error occurred. Please try again later.';
    }
  }

  if (err instanceof Error) {
    if (err.message.includes('timeout')) return 'The connection timed out. Please check your internet connectivity and try again.';
    if (err.message.includes('Network request failed')) return 'Unable to connect to the server. Please check your network connection and try again.';
    return err.message;
  }

  return fallback;
};

const isJsonBody = (body: unknown): body is Record<string, unknown> => {
  return !!body && typeof body === 'object' && !(body instanceof FormData);
};

const buildUrl = (path: string): string => {
  if (!API_BASE_URL) {
    throw new Error('Missing EXPO_PUBLIC_API_URL environment variable');
  }

  const base = API_BASE_URL.replace(/\/$/, '');
  const route = path.startsWith('/') ? path : `/${path}`;
  return `${base}${route}`;
};

const parseResponse = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (!text) return null;

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json') || contentType.includes('application/problem+json')) {
    return JSON.parse(text);
  }

  return text;
};

const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const {
    body,
    authToken,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers,
    ...rest
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const requestHeaders = new Headers(headers);

  if (authToken) {
    requestHeaders.set('Authorization', `Bearer ${authToken}`);
  }

  let normalizedBody: BodyInit | undefined;
  if (isJsonBody(body)) {
    requestHeaders.set('Content-Type', 'application/json');
    normalizedBody = JSON.stringify(body);
  } else {
    normalizedBody = body;
  }

  const url = buildUrl(path);
  console.log(`[API] ${rest.method ?? 'GET'} ${url}`);
  console.log('[API] Request headers:', Object.fromEntries(requestHeaders.entries()));
  if (normalizedBody) {
    console.log('[API] Request body:', normalizedBody);
  }

  try {
    const response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      body: normalizedBody,
      signal: controller.signal,
    });

    console.log(`[API] Response status: ${response.status} ${response.statusText}`);
    console.log('[API] Response headers:', Object.fromEntries(response.headers.entries()));

    const data = await parseResponse(response);
    console.log('[API] Response body:', data);

    if (!response.ok) {
      console.log(`[API] Error ${response.status}:`, data);
      if (response.status === 401) {
        unauthorizedHandler?.();
      }
      throw new ApiError(`Request failed with status ${response.status}`, response.status, data);
    }

    return data as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`[API] Timeout after ${timeoutMs}ms for ${rest.method ?? 'GET'} ${url}`);
      throw new Error(`Request timeout after ${timeoutMs}ms`);
    }

    console.error('[API] Unexpected error:', error);
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'GET' }),

  post: <T>(path: string, body?: RequestOptions['body'], options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),

  put: <T>(path: string, body?: RequestOptions['body'], options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),

  patch: <T>(path: string, body?: RequestOptions['body'], options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),

  delete: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};
