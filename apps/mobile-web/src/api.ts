import { io, type Socket } from 'socket.io-client';

const TOKEN_KEY = 'wr.mobileweb.token';

export function getApiOrigin(): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');
  return 'https://wicketroyale.vercel.app';
}

let socketInstance: Socket | null = null;

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${getApiOrigin()}/api/v1${path}`, {
    ...init,
    headers,
  });

  const json = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    error?: { message?: string; details?: { message?: string }[] };
  };

  if (!res.ok || json.success === false) {
    const detailMsg = json?.error?.details
      ?.map((d) => d?.message)
      .filter(Boolean)
      .join(' • ');
    throw new Error(detailMsg || json?.error?.message || `Request failed (${res.status})`);
  }

  return json.data as T;
}

export function getMobileSocket(): Socket {
  if (socketInstance?.connected) return socketInstance;
  const token = getToken();
  socketInstance = io(getApiOrigin(), {
    transports: ['websocket', 'polling'],
    auth: token ? { token } : undefined,
  });
  return socketInstance;
}

