const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;
const DEFAULT_TIMEOUT_MS = 15000;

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
  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    return response.json();
  }

  return response.text();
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

  try {
    const response = await fetch(buildUrl(path), {
      ...rest,
      headers: requestHeaders,
      body: normalizedBody,
      signal: controller.signal,
    });

    const data = await parseResponse(response);

    if (!response.ok) {
      throw new ApiError(`Request failed with status ${response.status}`, response.status, data);
    }

    return data as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Request timeout after ${timeoutMs}ms`);
    }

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
