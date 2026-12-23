'use client';

import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MaintenanceScreen, type MaintenanceStateDTO } from '@/components/brand/MaintenanceScreen';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { ApiClientError, apiFetch } from '@/lib/api';
import { ErrorCard } from './ErrorCard';
import { useAppStore, type AuthUser } from '@/store/useAppStore';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error, query) => {
            if (!query.meta?.hasRetryCard) useAppStore.getState().pushToast('error', error.message);
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            retry: 1,
          },
        },
      })
  );

  const pathname = usePathname();
  const user = useAppStore((s) => s.user);
  const authChecked = useAppStore((s) => s.authChecked);
  const setUser = useAppStore((s) => s.setUser);
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);
  const errorToast = toasts.find((t) => t.type === 'error');
  const [startupError, setStartupError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [maintenance, setMaintenance] = useState<MaintenanceStateDTO | null>(null);
  const started = useRef(false);

  const fetchMaintenance = useCallback(() => {
    apiFetch<MaintenanceStateDTO>('/maintenance')
      .then((res) => setMaintenance(res))
      .catch(() => {});
  }, []);

  const checkAuth = useCallback(() => {
    setStartupError(null);
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    apiFetch<{ user: AuthUser }>('/auth/me', { signal: controller.signal })
      .then((res) => setUser(res.user))
      .catch((err) => {
        // 401 UNAUTHORIZED simply means not logged in; network errors show retry
        if (err?.status === 401) {
          setUser(null);
        } else {
          setOpening(false);
          setStartupError(controller.signal.aborted
            ? 'The server took too long to respond. Check your connection and try again.'
            : err.message || 'Check your connection and try again.');
        }
      }).finally(() => window.clearTimeout(timeout));
  }, [setUser]);

  useEffect(() => {
    const report = (event: PromiseRejectionEvent) => {
      if (event.reason instanceof ApiClientError) {
        useAppStore.getState().pushToast('error', event.reason.message);
      }
    };
    window.addEventListener('unhandledrejection', report);
    return () => window.removeEventListener('unhandledrejection', report);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    try {
      setOpening(!sessionStorage.getItem('wr.launchShown'));
      sessionStorage.setItem('wr.launchShown', '1');
    } catch {
      setOpening(true);
    }
    checkAuth();
    fetchMaintenance();
    const id = window.setInterval(fetchMaintenance, 15_000);
    return () => window.clearInterval(id);
  }, [checkAuth, fetchMaintenance]);

  const isAdminUser = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const isExemptRoute =
    pathname?.startsWith('/admin') ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/maintenance';
  const showMaintenanceGate = Boolean(maintenance?.enabled && !isAdminUser && !isExemptRoute);

  return (
    <QueryClientProvider client={queryClient}>
      {!authChecked ? (
        <WicketRoyaleLoader
          opening={opening}
          message="Starting Wicket Royale..."
          subMessage="Verifying session and connecting to stadium servers"
          error={startupError}
          onRetry={checkAuth}
        />
      ) : showMaintenanceGate && maintenance ? (
        <MaintenanceScreen data={maintenance} onRefresh={fetchMaintenance} />
      ) : (
        children
      )}
      {errorToast && <ErrorCard key={errorToast.id} message={errorToast.message} onAction={() => dismissToast(errorToast.id)} />}
      <div
        aria-live="polite"
        className="fixed bottom-20 lg:bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      >
        {toasts.filter((t) => t.type !== 'error').map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto p-gutter-md rounded-md border flex items-center justify-between gap-gutter-sm text-body-sm font-medium shadow-lg ${
              t.type === 'success'
                ? 'bg-stadium-green/15 border-stadium-green text-primary-text'
                : 'bg-light-surface-container-low border-royal-gold text-primary-text'
            }`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="opacity-75 hover:opacity-100"
            >
              <span className="material-symbols-outlined text-body-md">close</span>
            </button>
          </div>
        ))}
      </div>
    </QueryClientProvider>
  );
}

