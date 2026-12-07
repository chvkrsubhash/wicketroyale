import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { io, type Socket } from 'socket.io-client';

const TOKEN_KEY = 'wr.mobile.accessToken';

/**
 * Resolves the API host automatically from Expo Go's dev server LAN IP
 * so an Android phone on the same Wi-Fi reaches :4000 without manual IP edits.
 */
export function getApiOrigin(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) return `http://${host}:4000`;
  }
  return 'http://10.0.2.2:4000';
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

