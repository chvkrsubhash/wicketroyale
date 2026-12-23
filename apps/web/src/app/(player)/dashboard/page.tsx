'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CardRarity, CricketCardDTO } from '@wicket-royale/shared-types';
import { LEVEL_MILESTONES, getRankTierForRating } from '@wicket-royale/game-config';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { StadiumArenaBackground } from '@/components/brand/StadiumArenaBackground';
import { BattleSelectionDrawer } from '@/components/lobby/BattleSelectionDrawer';
import { PlayerProfileModal } from '@/components/lobby/PlayerProfileModal';
import { RankEmblem } from '@/components/progression/RankEmblem';
import { LevelUpModal } from '@/components/progression/LevelUpModal';
import { apiFetch, apiFetchWithMeta } from '@/lib/api';
import { cardArt, showRoleArt } from '@/lib/cardArt';
import { useAppStore } from '@/store/useAppStore';

const NAV_ITEM = 'grid place-items-center min-h-11 px-gutter-lg lg:px-gutter-xl rounded';

const RARITY_EDGE: Record<CardRarity, string> = {
  COMMON: 'border-rarity-common',
  RARE: 'border-rarity-rare',
  EPIC: 'border-rarity-epic',
  LEGENDARY: 'border-royal-gold',
  MYTHIC: 'border-rarity-mythic',
};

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

  // Highest rated card in the middle.
  const [best, second, third] = [...(squadCards ?? [])].sort((a, b) => b.overallRating - a.overallRating);
  const squad = [second, best, third].filter((c): c is CricketCardDTO => Boolean(c));

  return (
    <main className="relative min-h-screen p-gutter-md lg:p-gutter-lg flex flex-col text-primary-text">
      <StadiumArenaBackground />

      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto flex flex-col justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="flex items-center gap-gutter-md rounded-md pr-gutter-lg text-left"
          >
            <img src="/images/wicket-royale-logo.jpg" alt="" className="w-14 h-14 rounded-md" />
            <span className="w-11 h-11 rounded-full bg-ball-red text-white grid place-items-center font-headline text-headline-sm">
              {dash.username.slice(0, 2).toUpperCase()}
            </span>
            <span>
              <span className="block font-headline text-headline-md leading-none">{dash.username}</span>
              <span className="block mt-1 text-body-md text-secondary-text">Level {dash.level}, view profile</span>
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <span className="flex items-center gap-gutter-sm min-h-11 px-gutter-lg rounded-full bg-light-surface-container-low">
              <span aria-hidden="true" className="w-4 h-4 rounded-full bg-royal-gold" />
              <span className="font-mono text-headline-sm tabular-nums">{dash.coins.toLocaleString()}</span>
              <span className="text-body-md text-secondary-text">coins</span>
            </span>
            <Link href="/packs" className="flex items-center min-h-11 px-gutter-xl rounded-full bg-royal-gold font-semibold text-body-lg">
              Shop and packs
            </Link>
            <Link href="/settings" className="flex items-center min-h-11 px-gutter-lg rounded-full bg-light-surface-container-low font-semibold text-body-md">
              Settings
            </Link>
          </div>
        </div>

        {dash.activeMatch && (
          <div className="self-center w-full max-w-xl p-gutter-md rounded-md bg-light-surface border-2 border-success flex items-center justify-between gap-gutter-md">
            <div>
              <p className="font-headline text-headline-sm">Your match is still running</p>
              <p className="text-body-sm text-secondary-text">
                {dash.activeMatch.mode.replace(/_/g, ' ')}, match #{dash.activeMatch.matchId}
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push(`/battle/${dash.activeMatch!.matchId}`)}
              className="min-h-11 px-gutter-xl rounded bg-stadium-green font-semibold text-body-lg hover:opacity-90"
            >
              Rejoin
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-gutter-md">
          <div className="w-44 lg:w-72 shrink-0 flex flex-col gap-gutter-md">
            <Link href="/leagues" className="flex items-center gap-gutter-md p-gutter-md rounded-md bg-light-surface">
              <RankEmblem tier={currentRankTier} size="sm" />
              <span>
                <span className="block font-headline text-headline-sm lg:text-headline-md leading-none">{currentRankTier.name}</span>
                <span className="block mt-1 text-body-md text-secondary-text">{dash.rating.toLocaleString()} rating</span>
              </span>
            </Link>
            {unclaimedMilestone && (
              <button
                type="button"
                onClick={() => setLevelUpModalLevel(unclaimedMilestone.level)}
                className="flex items-center justify-between gap-gutter-sm min-h-12 px-gutter-lg rounded-md bg-light-surface border-2 border-royal-gold font-semibold text-body-md"
              >
                Level {unclaimedMilestone.level} reward
                <span className="text-royal-gold">Claim</span>
              </button>
            )}
          </div>

          <div aria-label="Your best cards" role="group" className="flex-1 min-w-0 flex justify-center items-end pt-gutter-md">
            {squad.map((card, i) => {
              const middle = i === 1 || squad.length === 1;
              return (
                <Link
                  key={card.id}
                  href="/collection"
                  className={`relative overflow-hidden rounded-md bg-light-surface ${RARITY_EDGE[card.rarity]} ${
                    middle
                      ? 'z-10 w-32 lg:w-56 border-4'
                      : `w-24 lg:w-48 border-[3px] translate-y-3 ${i === 0 ? '-rotate-[7deg] -mr-3 lg:-mr-5' : 'rotate-[7deg] -ml-3 lg:-ml-5'}`
                  }`}
                >
                  <img
                    src={cardArt(card)}
                    alt=""
                    onError={showRoleArt(card.role)}
                    className={`w-full object-cover object-top ${middle ? 'h-28 lg:h-56' : 'h-20 lg:h-44'}`}
                  />
                  <span
                    className={`flex items-center justify-between gap-1 py-gutter-sm font-headline font-bold leading-none ${
                      middle ? 'px-gutter-md' : i === 0 ? 'pl-gutter-sm pr-5 lg:pr-8' : 'pr-gutter-sm pl-5 lg:pl-8'
                    }`}
                  >
                    <span className={`truncate ${middle ? 'text-base lg:text-2xl' : 'text-sm lg:text-xl'}`}>{card.playerName}</span>
                    <span className={`${middle ? 'text-2xl lg:text-4xl text-royal-gold' : 'text-lg lg:text-3xl'}`}>{card.overallRating}</span>
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="w-44 lg:w-72 shrink-0 flex flex-col gap-gutter-md">
            <button
              type="button"
              onClick={() => setBattleDrawerOpen(true)}
              className="min-h-24 lg:min-h-32 px-gutter-xl rounded-md bg-ball-red hover:bg-[#A91824] text-white text-left"
            >
              <span className="block font-headline font-bold text-[44px] lg:text-[60px] leading-none">Battle</span>
              <span className="block mt-1 text-body-md lg:text-body-lg">Quick play or ranked</span>
            </button>
            <Link href="/tournaments" className="flex items-center min-h-12 px-gutter-xl rounded-md bg-light-surface font-semibold text-body-lg">
              Tournaments
            </Link>
          </div>
        </div>

        <nav aria-label="Lobby" className="self-center flex flex-wrap justify-center gap-1 p-1.5 rounded-md bg-light-surface text-body-lg font-semibold">
          <Link href="/collection" className={NAV_ITEM}>Cards</Link>
          <Link href="/deck-builder" className={NAV_ITEM}>Deck builder</Link>
          <button
            type="button"
            onClick={() => pushToast('info', 'Tactical Potions: Win streaks grant bonus Royale Coins and XP!')}
            className={NAV_ITEM}
          >
            Potions
          </button>
          <button type="button" onClick={handleClaimDaily} className={NAV_ITEM}>Daily pass</button>
        </nav>
      </div>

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
