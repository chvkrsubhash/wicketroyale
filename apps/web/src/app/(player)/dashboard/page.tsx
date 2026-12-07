'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CricketCardDTO } from '@wicket-royale/shared-types';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { CricketCard } from '@/components/cards/CricketCard';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface DashboardData {
  isGuest: boolean;
  username: string;
  level: number;
  xp: number;
  coins: number;
  rating: number;
  rankTier: string;
  totalMatches: number;
  wins: number;
  losses: number;
  winRate: number;
  currentStreak: number;
  bestStreak: number;
  collectionOwned: number;
  collectionTotal: number;
  recentMatches: {
    matchId: string;
    mode: string;
    rules: { format: string };
    winnerId: string | null;
    participants: { userId: string; username: string; finalCardCount: number; ratingDelta: number }[];
  }[];
  activeMatch: {
    matchId: string;
    mode: string;
    totalRounds: number;
    rules: { deckSize: number };
    participants: { userId: string; username: string }[];
  } | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAppStore((s) => s.user);
  const authChecked = useAppStore((s) => s.authChecked);
  const setUser = useAppStore((s) => s.setUser);
  const pushToast = useAppStore((s) => s.pushToast);

  useEffect(() => {
    if (authChecked && !user) {
      router.replace('/login');
    }
  }, [authChecked, user, router]);

  const { data: dash, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    meta: { hasRetryCard: true },
    enabled: Boolean(user),
    queryFn: async () => {
      const d = await apiFetch<DashboardData>('/users/me/dashboard');
      if (user && !d.isGuest) {
        setUser({ ...user, coins: d.coins, rating: d.rating, level: d.level, xp: d.xp });
      }
      return d;
    },
  });

  const { data: featuredCards } = useQuery({
    queryKey: ['featured-cards'],
    enabled: authChecked && Boolean(user),
    queryFn: () => apiFetch<CricketCardDTO[]>('/cards?limit=3'),
  });

  if (!authChecked || !user || isLoading || error) {
    return (
      <WicketRoyaleLoader
        message="Loading Your Dashboard..."
        subMessage="Fetching your Season 4 rating, squad, and active matches"
        error={error ? (error as Error).message : null}
        onRetry={() => void refetch()}
      />
    );
  }

  async function handleClaimDaily() {
    try {
      const res = await apiFetch<{ coinsAwarded: number }>('/rewards/daily-claim', {
        method: 'POST',
      });
      pushToast('success', `Claimed +${res.coinsAwarded} Royale Coins!`);
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  const completionPct =
    dash && dash.collectionTotal > 0
      ? Math.round((dash.collectionOwned / dash.collectionTotal) * 100)
      : 0;

  return (
    <AppShell breadcrumb="Dashboard">
      {/* Welcome + Continue Active Match Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-7 p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-lg">
          <div>
            <p className="text-label-md text-royal-gold uppercase">
              Welcome back, {dash?.username ?? user?.username ?? 'Player'}
            </p>
            <h1 className="font-headline text-headline-lg mt-1">
              Ready for the next over?
            </h1>
            <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Current tier: <strong>{dash?.rankTier ?? 'Professional'}</strong> ({dash?.rating ?? 1000} Rating). Claim your daily login bonus or jump straight into a match.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <Link
              href="/multiplayer"
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-label font-semibold"
            >
              <span className="material-symbols-outlined text-body-lg">bolt</span>
              <span className="text-label-lg">Quick Play</span>
            </Link>
            <Link
              href="/play"
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label font-semibold text-label-lg"
            >
              Play vs Computer
            </Link>
            <Link
              href="/rooms"
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label font-semibold text-label-lg"
            >
              Create Private Room
            </Link>
          </div>
        </div>

        {/* Continue Active Match or Daily Login Widget */}
        {dash?.activeMatch ? (
          <div className="lg:col-span-5 p-gutter-xl rounded-md bg-stadium-green/25 border border-success/60 flex flex-col justify-between gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div>
                <span className="inline-flex items-center gap-gutter-xs text-label-sm text-success uppercase">
                  <span className="w-2 h-2 rounded-full bg-success" /> Active Match in Progress
                </span>
                <h2 className="font-headline text-headline-md mt-1">
                  {dash.activeMatch.mode} Battle
                </h2>
              </div>
              <span className="font-mono text-mono-md text-royal-gold tabular-nums">
                #{dash.activeMatch.matchId}
              </span>
            </div>
            <button
              type="button"
              onClick={() => router.push(`/battle/${dash.activeMatch!.matchId}`)}
              className="w-full py-gutter-sm rounded bg-success text-midnight-navy font-label font-semibold text-label-lg hover:opacity-90"
            >
              Rejoin Battle Arena →
            </button>
          </div>
        ) : (
          <div className="lg:col-span-5 p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-royal-gold/60 flex flex-col justify-between gap-gutter-md">
            <div>
              <span className="text-label-sm text-royal-gold uppercase">Daily Reward</span>
              <h2 className="font-headline text-headline-md mt-1">+100 Royale Coins</h2>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Collect your daily login reward to unlock new virtual card packs.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClaimDaily}
              disabled={dash?.isGuest}
              className="w-full py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold text-label-lg hover:opacity-90 disabled:opacity-50"
            >
              {dash?.isGuest ? 'Register to Claim Rewards' : 'Claim Daily Reward'}
            </button>
          </div>
        )}
      </section>

      {/* Player KPI Row */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-gutter-lg">
        <article className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Ranked Rating
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-mono-lg tabular-nums">
              {isLoading ? '—' : (dash?.rating ?? 1000).toLocaleString()}
            </span>
          </div>
          <span className="text-body-sm text-royal-gold">{dash?.rankTier ?? 'Professional'}</span>
        </article>

        <article className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Matches &amp; Win %
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-mono-lg tabular-nums">{dash?.winRate ?? 0}%</span>
            <span className="text-label-sm text-secondary-text tabular-nums">
              {dash?.totalMatches ?? 0} Played
            </span>
          </div>
          <span className="text-body-sm text-secondary-text tabular-nums">
            {dash?.wins ?? 0}W – {dash?.losses ?? 0}L
          </span>
        </article>

        <article className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Current Streak
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-mono-lg tabular-nums text-royal-gold">
              {dash?.currentStreak ?? 0} Wins
            </span>
            <span className="material-symbols-outlined text-royal-gold text-body-lg">
              local_fire_department
            </span>
          </div>
          <span className="text-body-sm text-secondary-text">
            Best: {dash?.bestStreak ?? 0} consecutive
          </span>
        </article>

        <article className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Collection Progress
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-mono-lg tabular-nums">
              {dash?.collectionOwned ?? 0} / {dash?.collectionTotal ?? 0}
            </span>
            <span className="text-label-sm text-royal-gold tabular-nums">{completionPct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden mt-1">
            <div className="h-full bg-royal-gold" style={{ width: `${completionPct}%` }} />
          </div>
        </article>
      </section>

      {/* Recent Match History + Featured Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        <div className="lg:col-span-8 flex flex-col gap-gutter-xl">
          <div className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-headline-sm">Recent Match History</h2>
              <Link href="/history" className="text-label-md text-light-primary dark:text-royal-gold hover:underline">
                View All
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-label-sm text-secondary-text">
                    <th className="px-gutter-lg py-gutter-sm">Opponent</th>
                    <th className="px-gutter-lg py-gutter-sm">Mode</th>
                    <th className="px-gutter-lg py-gutter-sm">Result</th>
                    <th className="px-gutter-lg py-gutter-sm text-right">Cards</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-md">
                  {dash?.recentMatches && dash.recentMatches.length > 0 ? (
                    dash.recentMatches.map((m) => {
                      const me = m.participants.find((p) => p.userId === user?.id);
                      const opp = m.participants.find((p) => p.userId !== user?.id);
                      const won = m.winnerId === user?.id;
                      const draw = m.winnerId === null;
                      return (
                        <tr key={m.matchId}>
                          <td className="px-gutter-lg py-gutter-md font-medium">
                            {opp?.username ?? 'Opponent'}
                          </td>
                          <td className="px-gutter-lg py-gutter-md text-secondary-text">
                            {m.mode} • {m.rules?.format}
                          </td>
                          <td className="px-gutter-lg py-gutter-md">
                            <span
                              className={`px-gutter-sm py-0.5 rounded-sm text-label-sm ${
                                won
                                  ? 'bg-stadium-green text-primary-text'
                                  : draw
                                  ? 'bg-royal-gold/20 text-royal-gold'
                                  : 'bg-error-crimson/20 border border-error-crimson text-dark-error'
                              }`}
                            >
                              {won ? 'Victory' : draw ? 'Draw' : 'Defeat'}
                            </span>
                          </td>
                          <td className="px-gutter-lg py-gutter-md text-right font-mono tabular-nums">
                            {me?.finalCardCount ?? 0}–{opp?.finalCardCount ?? 0}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-gutter-lg py-gutter-xl text-center text-body-sm text-secondary-text">
                        No completed matches yet. Start a Practice or Ranked match to build your record!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-gutter-md">
              <h2 className="font-headline text-headline-sm">Featured Squad Cards</h2>
              <Link href="/collection" className="text-label-md text-light-primary dark:text-royal-gold hover:underline">
                Open Collection
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              {featuredCards?.map((c) => <CricketCard key={c.id} card={c} />)}
            </div>
          </div>
        </div>

        {/* Right 4 cols */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm">Quick Actions</h2>
            <div className="space-y-gutter-sm">
              <Link
                href="/packs"
                className="block w-full py-gutter-sm px-gutter-md rounded bg-royal-gold text-midnight-navy text-center font-label font-semibold"
              >
                Open Card Packs
              </Link>
              <Link
                href="/deck-builder"
                className="block w-full py-gutter-sm px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-center font-label font-semibold"
              >
                Manage Custom Decks
              </Link>
              <Link
                href="/tournaments"
                className="block w-full py-gutter-sm px-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-center font-label font-semibold"
              >
                View Tournaments
              </Link>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

