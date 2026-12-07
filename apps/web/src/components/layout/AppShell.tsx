'use client';

import Link from 'next/link';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { useAppStore } from '@/store/useAppStore';

export function AppShell({
  breadcrumb,
  children,
}: {
  breadcrumb: string;
  children: React.ReactNode;
}) {
  const user = useAppStore((s) => s.user);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-primary-text">
      <header className="h-16 px-gutter-lg lg:px-gutter-xl border-b border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md min-w-0">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded bg-light-surface border border-light-outline-variant hover:border-royal-gold text-label-md font-semibold shrink-0"
          >
            <span className="material-symbols-outlined text-body-md">arrow_back</span>
            <span>Lobby</span>
          </Link>
          <div className="flex items-center gap-gutter-sm min-w-0">
            <AnimatedLogo size="sm" />
            <span className="font-headline text-headline-sm truncate">{breadcrumb}</span>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm">
          {user && (
            <div className="flex items-center gap-gutter-sm px-gutter-md py-1.5 rounded bg-light-surface border border-light-outline-variant">
              <span className="text-label-sm text-royal-gold font-semibold">
                LVL {user.level}
              </span>
              <span className="text-light-outline-variant">|</span>
              <span className="material-symbols-outlined text-royal-gold text-body-md">
                monetization_on
              </span>
              <span className="font-mono text-mono-md tabular-nums">
                {(user.coins ?? 0).toLocaleString()}
              </span>
            </div>
          )}
          <Link
            href="/settings"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface border border-light-outline-variant hover:border-royal-gold"
            title="Settings"
          >
            <span className="material-symbols-outlined text-body-lg">settings</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 p-gutter-lg lg:p-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl">
        {children}
      </main>
    </div>
  );
}
