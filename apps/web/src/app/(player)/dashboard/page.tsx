'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CricketCardDTO } from '@wicket-royale/shared-types';
import { LEVEL_MILESTONES, getRankTierForRating } from '@wicket-royale/game-config';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { StadiumArenaBackground } from '@/components/brand/StadiumArenaBackground';
import { CricketCard } from '@/components/cards/CricketCard';
import { BattleSelectionDrawer } from '@/components/lobby/BattleSelectionDrawer';
import { PlayerProfileModal } from '@/components/lobby/PlayerProfileModal';
import { RankEmblem } from '@/components/progression/RankEmblem';
import { LevelUpModal } from '@/components/progression/LevelUpModal';
import { apiFetch, apiFetchWithMeta } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface DashboardData {
  isGuest: boolean;
  username: string;
  level: number;
  xp: number;
  claimedLevelRewards?: number[];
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

  const [battleDrawerOpen, setBattleDrawerOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [levelUpModalLevel, setLevelUpModalLevel] = useState<number | null>(null);

  useEffect(() => {
    if (authChecked && !user) {
      router.replace('/login');
    } else if (authChecked && user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')) {
      router.replace('/admin');
    }
  }, [authChecked, user, router]);

  const { data: dash, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    enabled: Boolean(user),
    queryFn: async () => {
      const d = await apiFetch<DashboardData>('/users/me/dashboard');
      if (user && !d.isGuest) {
        setUser({ ...user, coins: d.coins, rating: d.rating, level: d.level, xp: d.xp });
      }
      return d;
    },
  });

  const { data: squadCards } = useQuery({
    queryKey: ['lobby-squad-cards', user?.id, user?.isGuest],
    enabled: Boolean(user),
    queryFn: async () => {
      if (user && !user.isGuest) {
        const res = await apiFetchWithMeta<CricketCardDTO[]>('/collection');
        if (res.data.length > 0) {
          return res.data.slice(0, 6);
        }
      }
      return apiFetch<CricketCardDTO[]>('/cards?limit=5');
    },
  });

  if (!authChecked || !user || isLoading || error || !dash) {
    return (
      <WicketRoyaleLoader
        message="Loading Wicket Royale Lobby..."
        subMessage="Preparing your active squad, rank tier, and match arena"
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

  const currentRankTier = getRankTierForRating(dash.rating);
  const unclaimedMilestone = LEVEL_MILESTONES.find(
    (m) => dash.level >= m.level && !(dash.claimedLevelRewards ?? []).includes(m.level)
  );

  return (
    <main className="relative min-h-screen p-gutter-md lg:p-gutter-lg flex flex-col text-[#0F172A]">
      <StadiumArenaBackground />

      {/* Clash-Style Main Lobby HUD Stage */}
      <section className="relative z-10 flex-1 max-w-7xl w-full mx-auto rounded-md border-2 border-[#B8860B]/70 bg-transparent p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-lg overflow-hidden">

        {/* TOP ROW: Top-Left Cluster & Top-Right Cluster */}
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-gutter-md">
          {/* Top-Left Cluster (Vertical Stack): Profile Button -> Rank Logo -> Tournaments */}
          <div className="flex flex-col gap-gutter-sm items-start">
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="flex items-center gap-gutter-sm p-gutter-sm pr-gutter-md rounded-md bg-light-surface border border-royal-gold hover:bg-light-surface-container-high text-left"
            >
              <div className="relative w-11 h-11 rounded bg-emerald-100 border-2 border-[#166534] text-[#0F172A] flex items-center justify-center font-headline text-headline-sm shrink-0">
                {dash.username.slice(0, 2).toUpperCase()}
                <span className="absolute -bottom-1 -right-1 px-1 rounded bg-amber-300 border border-[#B8860B] text-[#0F172A] font-mono text-[10px] font-bold">
                  {dash.level}
                </span>
              </div>
              <div>
                <p className="font-headline text-headline-sm leading-tight">
                  {dash.username}
                </p>
                <span className="text-label-sm text-info">View Player Profile →</span>
              </div>
            </button>

            <Link
              href="/leagues"
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant hover:border-royal-gold transition-colors"
            >
              <RankEmblem tier={currentRankTier} size="sm" />
              <div>
                <p className="text-label-sm text-secondary-text uppercase leading-none">
                  Ranked League
                </p>
                <p className="font-headline text-label-lg text-royal-gold">
                  {currentRankTier.name} • {dash.rating.toLocaleString()}
                </p>
                <span className="text-[10px] font-bold text-stadium-green">View Leagues →</span>
              </div>
            </Link>

            {unclaimedMilestone && (
              <button
                type="button"
                onClick={() => setLevelUpModalLevel(unclaimedMilestone.level)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FEF9E7] border border-royal-gold text-xs font-black text-royal-gold hover:bg-amber-50 transition-colors cursor-pointer"
              >
                <span>🎉 Level {unclaimedMilestone.level} Reward Ready — Claim!</span>
              </button>
            )}

            <Link
              href="/tournaments"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant hover:border-royal-gold text-label-md font-semibold"
            >
              <span className="material-symbols-outlined text-royal-gold text-body-lg">
                emoji_events
              </span>
              <span>Tournaments</span>
            </Link>
          </div>

          {/* Top-Right Cluster: Resource Counters (Coins & Rating) + Shop Button */}
          <div className="flex flex-col items-end gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant">
                <span className="material-symbols-outlined text-royal-gold text-body-lg">
                  monetization_on
                </span>
                <span className="font-mono text-mono-md font-bold tabular-nums">
                  {dash.coins.toLocaleString()}
                </span>
                <span className="text-label-sm text-secondary-text">Coins</span>
              </div>
              <div className="flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant">
                <span className="material-symbols-outlined text-royal-gold text-body-lg">
                  emoji_events
                </span>
                <span className="font-mono text-mono-md font-bold tabular-nums">
                  {dash.rating.toLocaleString()}
                </span>
                <span className="text-label-sm text-secondary-text">Rating</span>
              </div>
            </div>

            <Link
              href="/packs"
              className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-amber-300 border-2 border-[#B8860B] text-[#0F172A] font-label font-bold text-label-lg hover:bg-amber-200 shadow-sm"
            >
              <span className="material-symbols-outlined text-body-lg">shopping_cart</span>
              <span>Shop &amp; Packs</span>
            </Link>
          </div>
        </div>

        {/* CENTER STAGE: Pre-Match / Available Squad Showcase */}
        <div className="relative z-10 flex flex-col items-center gap-gutter-md my-auto py-gutter-md">
          {dash.activeMatch && (
            <div className="w-full max-w-xl p-gutter-md rounded-md bg-light-surface border-2 border-success flex items-center justify-between gap-gutter-md">
              <div>
                <span className="text-label-sm text-success uppercase font-semibold">
                  Active Match in Progress (#{dash.activeMatch.matchId})
                </span>
                <p className="font-headline text-headline-sm">
                  {dash.activeMatch.mode} Battle
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push(`/battle/${dash.activeMatch!.matchId}`)}
                className="px-gutter-lg py-gutter-xs rounded bg-emerald-200 border-2 border-[#166534] text-[#0F172A] font-label font-bold text-label-md"
              >
                Rejoin →
              </button>
            </div>
          )}

          <div className="text-center rounded-md bg-white/95 border-2 border-[#B8860B] px-6 py-2 shadow-md">
            <span className="text-label-sm font-mono font-bold text-[#9A7009] uppercase tracking-wider">
              Pre-Match Active Lineup
            </span>
            <h1 className="font-headline text-headline-lg text-[#0F172A]">AVAILABLE SQUAD</h1>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm w-full">
            {squadCards?.map((c) => (
              <CricketCard
                key={c.id}
                card={c}
                onClick={() => router.push('/collection')}
              />
            ))}
          </div>
        </div>

        {/* BOTTOM ROW: Bottom-Left Cluster & Bottom-Right Cluster */}
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-gutter-md">
          {/* Bottom-Left Cluster: Primary Battle Trigger + Monthly Events / Pass */}
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => setBattleDrawerOpen(true)}
              className="inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-gradient-to-b from-amber-200 to-amber-400 border-2 border-[#B8860B] text-[#0F172A] font-headline text-headline-md hover:brightness-95 shadow-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-display-md">swords</span>
              <div className="text-left leading-tight">
                <span className="block">BATTLE</span>
                <span className="block text-[11px] font-label font-normal opacity-90">
                  Regular &amp; Ranked
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={handleClaimDaily}
              className="flex flex-col items-center justify-center px-gutter-md py-gutter-sm rounded-md bg-light-surface border border-light-outline-variant hover:border-royal-gold"
            >
              <span className="material-symbols-outlined text-stadium-green text-headline-md">
                calendar_month
              </span>
              <span className="text-label-sm font-semibold mt-0.5">
                Daily Pass
              </span>
            </button>
          </div>

          {/* Bottom-Right Cluster: Deck Builder + 2 Circular Quick-Slots (Potions & Deck Cards) */}
          <div className="flex items-end gap-gutter-md">
            <Link
              href="/deck-builder"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-light-surface border border-light-outline-variant hover:border-royal-gold font-label font-semibold text-label-md"
            >
              <span className="material-symbols-outlined text-royal-gold text-body-lg">
                layers
              </span>
              <span>Deck Builder</span>
            </Link>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() =>
                  pushToast(
                    'info',
                    'Tactical Potions: Win streaks grant bonus Royale Coins and XP!'
                  )
                }
                title="Potions & Match Boosters"
                className="w-14 h-14 rounded-full bg-light-surface border-2 border-info flex flex-col items-center justify-center hover:bg-light-surface-container-high"
              >
                <span className="material-symbols-outlined text-info text-headline-sm">
                  science
                </span>
                <span className="text-[10px] font-semibold">Potions</span>
              </button>

              <Link
                href="/collection"
                title="Deck Cards & Collection"
                className="w-14 h-14 rounded-full bg-light-surface border-2 border-royal-gold flex flex-col items-center justify-center hover:bg-light-surface-container-high"
              >
                <span className="material-symbols-outlined text-royal-gold text-headline-sm">
                  style
                </span>
                <span className="text-[10px] font-semibold">Cards</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Battle Selection Drawer */}
      <BattleSelectionDrawer
        open={battleDrawerOpen}
        onClose={() => setBattleDrawerOpen(false)}
      />

      {/* Player Profile Modal */}
      <PlayerProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        dash={dash}
        squadCards={squadCards ?? []}
        onClaimLevel={(lvl) => setLevelUpModalLevel(lvl)}
      />

      {/* Celebratory Level Up Reward Modal */}
      <LevelUpModal
        open={levelUpModalLevel !== null}
        level={levelUpModalLevel ?? 2}
        onClose={() => setLevelUpModalLevel(null)}
        onClaimed={(res) => {
          pushToast('success', `Claimed Level ${res.level} rewards: +${res.coinsAwarded} Coins!`);
          queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        }}
      />
    </main>
  );
}
