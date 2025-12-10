const DEFAULT_API_BASE_URL = 'http://localhost:4000/api';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

interface ApiOptions<TBody = unknown> {
  method?: string;
  body?: TBody;
  token?: string | null;
  headers?: Record<string, string>;
}

export async function apiFetch<TResponse, TBody = unknown>(
  path: string,
  options: ApiOptions<TBody> = {},
): Promise<TResponse> {
  const {
    method = 'GET',
    body,
    token,
    headers = {},
  } = options;

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  const authToken = token ?? localStorage.getItem('authToken');
  if (authToken) {
    finalHeaders.Authorization = `Bearer ${authToken}`;
  }

  let requestBody: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    finalHeaders['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(url, {
    method,
    headers: finalHeaders,
    body: requestBody,
  });

  const text = await response.text();
  const data = text ? safeParseJSON(text) : null;

  if (!response.ok) {
    const message = extractErrorMessage(data) || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data as TResponse;
}

function safeParseJSON(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function extractErrorMessage(data: unknown): string | undefined {
  if (typeof data === 'string') {
    return data;
  }

  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    const message = record.message ?? record.error;
    return typeof message === 'string' ? message : undefined;
  }

  return undefined;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function getApiOrigin(): string {
  try {
    const url = new URL(API_BASE_URL);
    const pathname = url.pathname.replace(/\/api\/?$/, "/").replace(/\/+$/, "/");
    const origin = `${url.protocol}//${url.host}`;
    const basePath = pathname === "/" ? "" : pathname.slice(0, -1);
    return `${origin}${basePath}`;
  } catch {
    return API_BASE_URL.replace(/\/api\/?$/, "");
  }
}

