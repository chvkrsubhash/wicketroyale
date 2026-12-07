'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { apiFetch } from '@/lib/api';
import { useAppStore, type AuthUser } from '@/store/useAppStore';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            retry: 1,
          },
        },
      })
  );

  const authChecked = useAppStore((s) => s.authChecked);
  const setUser = useAppStore((s) => s.setUser);
  const setAuthChecked = useAppStore((s) => s.setAuthChecked);
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);
  const [startupError, setStartupError] = useState<string | null>(null);

  const checkAuth = useCallback(() => {
    setStartupError(null);
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    apiFetch<{ user: AuthUser }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch((err) => {
        // 401 UNAUTHORIZED simply means not logged in; network errors show retry
        if (err?.status === 401) {
          setUser(null);
          setAuthChecked(true);
        } else {
          setUser(null);
          setAuthChecked(true);
        }
      });
  }, [setUser, setAuthChecked]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      {!authChecked ? (
        <WicketRoyaleLoader
          message="Starting Wicket Royale..."
          subMessage="Verifying session and connecting to stadium servers"
          error={startupError}
          onRetry={checkAuth}
        />
      ) : (
        children
      )}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-20 lg:bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto p-gutter-md rounded-md border flex items-center justify-between gap-gutter-sm text-body-sm font-medium shadow-lg ${
              t.type === 'error'
                ? 'bg-dark-surface-container-low border-error-crimson text-dark-error'
                : t.type === 'success'
                ? 'bg-stadium-green border-success text-primary-text'
                : 'bg-dark-surface-container-low border-royal-gold text-primary-text'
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

