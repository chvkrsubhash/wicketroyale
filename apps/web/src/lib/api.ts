import type { ApiResponse } from '@wicket-royale/shared-types';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'production' ? '/api/v1' : 'http://localhost:4000/api/v1');

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number
  ) {
    super(message);
  }
}

async function requestApi<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
  }).catch((error: Error) => {
    if (error.name === 'AbortError') throw error;
    throw new ApiClientError('NETWORK_ERROR', 'Check your connection and try again.', 0);
  });

  const json = await res.json().catch(() => {
    throw new ApiClientError('INVALID_RESPONSE', 'The server could not complete the request. Please try again.', res.status);
  }) as ApiResponse<T>;
  if (!res.ok || !json.success) {
    throw new ApiClientError(
      json.error?.code || 'API_ERROR',
      json.error?.message || `Request failed (${res.status})`,
      res.status
    );
  }
  return json;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const json = await requestApi<T>(path, options);
  return json.data as T;
}

export async function apiFetchWithMeta<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const json = await requestApi<T>(path, options);
  return { data: json.data as T, meta: json.meta };
}

