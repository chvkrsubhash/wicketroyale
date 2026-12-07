'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: 'analytics' },
  { href: '/admin/users', label: 'Users', icon: 'manage_accounts' },
  { href: '/admin/players', label: 'Cricket Players', icon: 'sports_cricket' },
  { href: '/admin/cards', label: 'Cards', icon: 'style' },
  { href: '/admin/import', label: 'Bulk CSV Import', icon: 'upload_file' },
  { href: '/admin/reports', label: 'Player Reports', icon: 'flag' },
  { href: '/admin/rules', label: 'Game Rules', icon: 'gavel' },
  { href: '/admin/audit', label: 'Audit Logs', icon: 'history_edu' },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const user = useAppStore((s) => s.user);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-surface text-dark-on-surface p-gutter-xl">
        <div className="max-w-md w-full p-gutter-xl rounded-md bg-dark-surface-container-low border border-error-crimson text-center space-y-gutter-md">
          <h1 className="font-headline text-headline-md text-dark-error">
            Administrator Access Required
          </h1>
          <p className="text-body-md text-secondary-text">
            Your account does not have administrator permissions.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-gutter-lg py-gutter-sm rounded bg-royal-gold text-midnight-navy font-semibold"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col justify-between min-h-screen border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div>
          <div className="h-16 px-gutter-lg flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
            <Link href="/dashboard" className="flex items-center gap-gutter-sm">
              <img
                src="/images/crest-logo.svg"
                alt="Wicket Royale"
                className="w-7 h-7 rounded-sm object-cover border border-royal-gold"
              />
              <span className="font-headline text-headline-sm">WR ADMIN</span>
            </Link>
            <span className="px-1.5 py-0.5 rounded-sm bg-error-crimson/20 border border-error-crimson text-light-error dark:text-dark-error text-label-sm">
              OPS
            </span>
          </div>

          <nav aria-label="Administrator navigation" className="p-gutter-md space-y-1 text-body-sm">
            {ADMIN_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-semibold'
                      : 'flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                  }
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <Link
              href="/dashboard"
              className="flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded text-royal-gold hover:bg-dark-surface-container mt-4"
            >
              <span className="material-symbols-outlined text-body-lg">arrow_back</span>
              <span>Player App</span>
            </Link>
          </nav>
        </div>

        <div className="p-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant text-body-sm">
          <div className="flex items-center justify-between">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              WebSocket Engine
            </span>
            <span className="text-success font-mono">ONLINE</span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-gutter-xl border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-lg">
          <h1 className="font-headline text-headline-md">{title}</h1>
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <span className="material-symbols-outlined text-body-lg">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
            <span className="text-label-lg font-medium">
              Admin: {user?.username ?? 'Operator'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl">
          {children}
        </main>
      </div>
    </div>
  );
}

