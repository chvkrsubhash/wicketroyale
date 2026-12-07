'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { getRankTierForRating } from '@wicket-royale/game-config';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/play', label: 'Play', icon: 'swords' },
  { href: '/multiplayer', label: 'Multiplayer', icon: 'public' },
  { href: '/rooms', label: 'Private Rooms', icon: 'meeting_room' },
  { href: '/collection', label: 'Collection', icon: 'style' },
  { href: '/deck-builder', label: 'Deck Builder', icon: 'layers' },
  { href: '/packs', label: 'Card Packs', icon: 'redeem' },
  { href: '/tournaments', label: 'Tournaments', icon: 'emoji_events' },
  { href: '/leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
  { href: '/history', label: 'Match History', icon: 'history' },
  { href: '/friends', label: 'Friends', icon: 'group' },
  { href: '/achievements', label: 'Achievements', icon: 'workspace_premium' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
];

export function AppShell({
  breadcrumb,
  children,
}: {
  breadcrumb: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    enabled: Boolean(user && !user.isGuest),
    queryFn: () =>
      apiFetch<{ _id: string; title: string; body: string; read: boolean; createdAt: string }[]>(
        '/notifications'
      ),
  });
  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0;

  async function markAllRead() {
    await apiFetch('/notifications/read-all', { method: 'POST' });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }

  const rating = user?.rating ?? 1000;
  const tierName = getRankTierForRating(rating).name;
  const initials = (user?.username ?? 'WR').slice(0, 2).toUpperCase();

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    router.push('/login');
  }

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-60 shrink-0 flex-col justify-between min-h-screen border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div>
          <Link
            href="/"
            className="h-16 px-gutter-lg flex items-center gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant"
          >
            <AnimatedLogo size="sm" />
            <span className="font-headline text-headline-sm tracking-tight">
              WICKET ROYALE
            </span>
          </Link>

          <nav aria-label="Player navigation" className="p-gutter-md space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-label font-semibold'
                      : 'flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change'
                  }
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="text-label-lg">{item.label}</span>
                </Link>
              );
            })}
            {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
              <Link
                href="/admin"
                className="flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded text-royal-gold hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span className="text-label-lg">Admin Console</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="p-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="p-gutter-md rounded bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between">
            <div>
              <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                SEASON 4 TIER
              </p>
              <p className="font-headline text-headline-sm text-royal-gold">{tierName}</p>
            </div>
            <span className="font-mono text-mono-md tabular-nums">
              {rating.toLocaleString()}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-midnight-navy/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-dark-outline-variant p-gutter-md flex flex-col gap-1 overflow-y-auto">
            <div className="flex items-center justify-between pb-gutter-md mb-gutter-sm border-b border-dark-outline-variant">
              <span className="font-headline text-headline-sm">WICKET ROYALE</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded hover:bg-dark-surface-container text-label-lg"
              >
                <span className="material-symbols-outlined text-body-lg">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-gutter-lg lg:px-gutter-xl border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-lg">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded bg-dark-surface-container border border-dark-outline-variant"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-gutter-xs text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              <span>Wicket Royale</span>
              <span aria-hidden="true">/</span>
              <span className="text-light-on-surface dark:text-dark-on-surface font-medium truncate">
                {breadcrumb}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-gutter-sm sm:gap-gutter-md">
            <div className="flex items-center gap-gutter-sm px-gutter-md py-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <span className="text-label-sm text-royal-gold">
                LVL {user?.level ?? 1}
              </span>
              <span className="text-light-outline-variant dark:text-dark-outline-variant">|</span>
              <span
                className="material-symbols-outlined text-royal-gold text-body-md"
                aria-hidden="true"
              >
                monetization_on
              </span>
              <span className="font-mono text-mono-md tabular-nums">
                {(user?.coins ?? 0).toLocaleString()}
              </span>
            </div>

            {user && !user.isGuest && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-royal-gold transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-error-crimson text-primary-text text-label-sm flex items-center justify-center font-mono tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-2xl z-40 space-y-gutter-sm">
                    <div className="flex items-center justify-between pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <span className="font-headline text-headline-sm">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-label-sm text-royal-gold hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-1.5 text-body-sm">
                      {notifications && notifications.length > 0 ? (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n._id}
                            className={`p-gutter-sm rounded ${
                              n.read
                                ? 'opacity-70 bg-light-surface-container dark:bg-dark-surface-container'
                                : 'bg-light-surface-container-high dark:bg-dark-surface-container-high border border-royal-gold/40'
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {n.body}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant py-2">
                          No notifications yet.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-royal-gold transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            {user ? (
              <div className="flex items-center gap-gutter-sm pl-gutter-sm border-l border-light-outline-variant dark:border-dark-outline-variant">
                <div className="relative w-8 h-8 rounded-full bg-stadium-green text-primary-text flex items-center justify-center font-headline text-label-lg">
                  {initials}
                  <span
                    className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-success border-2 border-dark-surface-container-low"
                    aria-label="Online"
                  />
                </div>
                <span className="hidden sm:inline text-label-lg font-medium">
                  {user.username}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign Out"
                  className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-error-crimson"
                >
                  <span className="material-symbols-outlined text-body-lg">logout</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="px-gutter-md py-1.5 rounded bg-royal-gold text-midnight-navy text-label-md font-semibold"
              >
                Sign In
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-gutter-lg lg:p-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl pb-24 lg:pb-gutter-xl">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low grid grid-cols-5"
      >
        <Link
          href="/dashboard"
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname === '/dashboard'
              ? 'text-royal-gold'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-body-lg">dashboard</span>
          <span className="text-label-sm">Home</span>
        </Link>
        <Link
          href="/play"
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname === '/play'
              ? 'text-royal-gold'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-body-lg">swords</span>
          <span className="text-label-sm">Play</span>
        </Link>
        <Link
          href="/collection"
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname === '/collection'
              ? 'text-royal-gold'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-body-lg">style</span>
          <span className="text-label-sm">Cards</span>
        </Link>
        <Link
          href="/leaderboard"
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname === '/leaderboard'
              ? 'text-royal-gold'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-body-lg">leaderboard</span>
          <span className="text-label-sm">Ranks</span>
        </Link>
        <Link
          href="/settings"
          className={`flex flex-col items-center justify-center gap-0.5 ${
            pathname === '/settings'
              ? 'text-royal-gold'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-body-lg">person</span>
          <span className="text-label-sm">Profile</span>
        </Link>
      </nav>
    </div>
  );
}

