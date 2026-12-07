import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { io, type Socket } from 'socket.io-client';

const TOKEN_KEY = 'wr.mobile.accessToken';

const DEFAULT_API_ORIGIN = 'https://wicketroyale.vercel.app';

/**
 * Connects to the live Wicket Royale Vercel backend by default so Android Expo Go
 * works from any network without needing a local API server on port 4000.
 * Set EXPO_PUBLIC_API_URL to override for local development.
 */
export function getApiOrigin(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');
  return DEFAULT_API_ORIGIN;
}

let cachedToken: string | null = null;
let socketInstance: Socket | null = null;

export async function setAccessToken(token: string | null): Promise<void> {
  cachedToken = token;
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  if (cachedToken) return cachedToken;
  cachedToken = await AsyncStorage.getItem(TOKEN_KEY);
  return cachedToken;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  const base = getApiOrigin();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${base}/api/v1${path}`, {
    ...init,
    headers,
  });

  const json = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    error?: { message?: string };
  };

  if (!res.ok || json.success === false) {
    throw new Error(json?.error?.message || `Request failed (${res.status})`);
  }

  return json.data as T;
}

export async function getMobileSocket(): Promise<Socket> {
  if (socketInstance?.connected) return socketInstance;
  const token = await getAccessToken();
  socketInstance = io(getApiOrigin(), {
    transports: ['websocket', 'polling'],
    auth: token ? { token } : undefined,
  });
  return socketInstance;
}

