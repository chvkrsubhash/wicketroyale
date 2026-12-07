'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { CricketCardDTO } from '@wicket-royale/shared-types';
import { getRankTierForRating } from '@wicket-royale/game-config';
import { apiFetch, apiFetchWithMeta } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { RankEmblem } from '@/components/progression/RankEmblem';
import { LevelProgressionPanel } from '@/components/progression/LevelProgressionPanel';

interface ProfileDashboardData {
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
}

export function PlayerProfileModal({
  open,
  onClose,
  dash,
  squadCards,
  onClaimLevel,
}: {
  open: boolean;
  onClose: () => void;
  dash: ProfileDashboardData;
  squadCards: CricketCardDTO[];
  onClaimLevel?: (level: number) => void;
}) {
  const router = useRouter();
  const setUser = useAppStore((s) => s.setUser);
  const [activeTab, setActiveTab] = useState<
    'PROFILE' | 'STATS' | 'TEAMS' | 'SOCIAL' | 'INBOX' | 'SETTINGS'
  >('PROFILE');

  const { data: collectionRes } = useQuery({
    queryKey: ['profile-collection'],
    enabled: open,
    queryFn: () => apiFetchWithMeta<CricketCardDTO[]>('/collection'),
  });

  const { data: achievementsRes } = useQuery({
    queryKey: ['profile-achievements'],
    enabled: open && (activeTab === 'STATS' || activeTab === 'PROFILE'),
    queryFn: () =>
      apiFetch<
        {
          _id: string;
          title: string;
          description: string;
          rewardCoins: number;
          targetCount: number;
          progress: number;
          completed: boolean;
        }[]
      >('/achievements'),
  });

  const { data: friendsRes } = useQuery({
    queryKey: ['profile-friends'],
    enabled: open && activeTab === 'SOCIAL',
    queryFn: () =>
      apiFetch<{ friends: { _id: string; username: string; level: number }[] }>('/friends'),
  });

  const { data: inboxRes } = useQuery({
    queryKey: ['profile-inbox'],
    enabled: open && activeTab === 'INBOX',
    queryFn: () =>
      apiFetch<{ _id: string; title: string; body: string; createdAt: string }[]>(
        '/notifications'
      ),
  });

  if (!open) return null;

  const mostUsedCard = squadCards[0] ?? collectionRes?.data?.[0] ?? null;
  const deckGridCards = (squadCards.length > 0 ? squadCards : collectionRes?.data ?? []).slice(0, 10);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-md bg-light-surface border-2 border-royal-gold overflow-hidden"
      >
        {/* Top Modal Tabs + Red Close Button */}
        <div className="flex items-center justify-between px-gutter-md py-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low gap-gutter-sm overflow-x-auto">
          <div className="flex items-center gap-1" role="tablist">
            {(
              [
                ['PROFILE', 'My Profile'],
                ['STATS', 'Stats & Achievements'],
                ['TEAMS', 'Teams'],
                ['SOCIAL', 'Social'],
                ['INBOX', 'Inbox'],
                ['SETTINGS', 'Settings'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={`px-gutter-md py-gutter-xs rounded text-label-md font-semibold whitespace-nowrap ${
                  activeTab === key
                    ? 'bg-royal-gold text-white'
                    : 'text-secondary-text hover:bg-light-surface-container-high'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Player Profile"
            className="w-8 h-8 shrink-0 rounded bg-error-crimson text-white flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-gutter-lg space-y-gutter-md max-h-[82vh] overflow-y-auto">
          {activeTab === 'PROFILE' && (
            <>
              {/* Top Summary Banner (3 Metric Boxes: T20, ODI, Test) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <div className="p-gutter-md rounded border border-royal-gold bg-light-surface-container-low flex items-center justify-between">
                  <div>
                    <span className="text-label-sm font-mono text-royal-gold">T20</span>
                    <p className="font-headline text-headline-sm">T20I Format</p>
                    <p className="text-body-sm text-secondary-text font-mono">
                      Rating: {dash.rating.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-royal-gold text-display-md">
                    military_tech
                  </span>
                </div>
                <div className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between">
                  <div>
                    <span className="text-label-sm font-mono text-info">ODI</span>
                    <p className="font-headline text-headline-sm">ODI Format</p>
                    <p className="text-body-sm text-secondary-text font-mono">
                      Matches: {dash.totalMatches}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-info text-display-md">
                    sports_cricket
                  </span>
                </div>
                <div className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between">
                  <div>
                    <span className="text-label-sm font-mono text-stadium-green">TEST</span>
                    <p className="font-headline text-headline-sm">Test Format</p>
                    <p className="text-body-sm text-secondary-text font-mono">
                      Win Rate: {dash.winRate}%
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-stadium-green text-display-md">
                    shield
                  </span>
                </div>
              </div>

              {/* Middle Player & Team Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {/* Left Column: Player Identity */}
                <div className="p-gutter-md rounded border border-light-outline-variant bg-light-surface space-y-gutter-md">
                  <div className="flex items-center gap-gutter-md">
                    <div className="relative w-14 h-14 rounded-md bg-stadium-green text-white flex items-center justify-center font-headline text-headline-md shrink-0">
                      {dash.username.slice(0, 2).toUpperCase()}
                      <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded bg-royal-gold text-white font-mono text-label-sm">
                        {dash.level}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 id="profile-modal-title" className="font-headline text-headline-md truncate">
                        {dash.username}
                      </h2>
                      <p className="text-label-sm text-secondary-text">
                        Achievements • {dash.collectionOwned}/{dash.collectionTotal} Cards
                      </p>
                      <div className="w-full h-2 rounded-full bg-light-surface-container-high mt-1 overflow-hidden">
                        <div
                          className="h-full bg-royal-gold"
                          style={{
                            width: `${
                              dash.collectionTotal > 0
                                ? Math.round((dash.collectionOwned / dash.collectionTotal) * 100)
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between">
                    <span className="text-body-sm font-medium">
                      Matches Won in Arena:
                    </span>
                    <span className="font-mono text-mono-lg text-royal-gold tabular-nums">
                      {dash.wins}
                    </span>
                  </div>
                </div>

                {/* Right Column: Team & Rank Stats */}
                <div className="p-gutter-md rounded border border-light-outline-variant bg-light-surface space-y-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant">
                    <div className="flex items-center gap-gutter-sm">
                      <RankEmblem tier={getRankTierForRating(dash.rating)} size="sm" />
                      <div>
                        <span className="text-label-sm text-secondary-text block">Team Name</span>
                        <span className="font-headline text-headline-sm">Royal Strikers</span>
                      </div>
                    </div>
                    <Link
                      href="/leagues"
                      onClick={onClose}
                      className="text-[11px] font-bold text-stadium-green hover:underline shrink-0"
                    >
                      View Ranked Leagues Roadmap →
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-gutter-sm text-body-sm">
                    <div className="p-gutter-xs rounded bg-light-surface-container-low">
                      <span className="text-label-sm text-secondary-text block">Ranked Trophy</span>
                      <span className="font-mono font-bold text-royal-gold">
                        {dash.rating.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-gutter-xs rounded bg-light-surface-container-low">
                      <span className="text-label-sm text-secondary-text block">Ranked Standings</span>
                      <span className="font-mono font-bold">{getRankTierForRating(dash.rating).name}</span>
                    </div>
                    <div className="p-gutter-xs rounded bg-light-surface-container-low">
                      <span className="text-label-sm text-secondary-text block">All-Time Best</span>
                      <span className="font-mono font-bold">{dash.rating.toLocaleString()}</span>
                    </div>
                    <div className="p-gutter-xs rounded bg-light-surface-container-low">
                      <span className="text-label-sm text-secondary-text block">Current Streak</span>
                      <span className="font-mono font-bold text-success">
                        {dash.currentStreak} Wins
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Loadout Showcase */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md">
                {/* Left Box: Most Used Card */}
                <div className="md:col-span-4 p-gutter-md rounded border border-royal-gold bg-light-surface-container-low flex items-center gap-gutter-md">
                  {mostUsedCard ? (
                    <>
                      <img
                        src={mostUsedCard.artworkUrl || '/images/default-player.svg'}
                        alt={mostUsedCard.playerName}
                        className="w-16 h-20 rounded object-cover object-top border border-royal-gold shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-label-sm text-royal-gold uppercase">Most Used Card</span>
                        <h3 className="font-headline text-headline-sm truncate">
                          {mostUsedCard.playerName}
                        </h3>
                        <p className="text-body-sm text-secondary-text">
                          {mostUsedCard.countryCode} • {mostUsedCard.format} • OVR{' '}
                          {mostUsedCard.overallRating}
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="text-body-sm text-secondary-text">No cards in squad yet.</p>
                  )}
                </div>

                {/* Right Grid: Active Deck Lineup (2-row horizontal icon grid) */}
                <div className="md:col-span-8 p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low space-y-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-label-md font-semibold">Cards Theme / Active Deck Lineup</span>
                    <Link href="/deck-builder" onClick={onClose} className="text-label-sm text-info hover:underline">
                      Edit Deck →
                    </Link>
                  </div>
                  <div className="grid grid-cols-5 gap-gutter-xs">
                    {deckGridCards.map((c) => (
                      <div
                        key={c.id}
                        title={`${c.playerName} (${c.overallRating})`}
                        className="p-1 rounded bg-light-surface border border-light-outline-variant flex flex-col items-center text-center"
                      >
                        <img
                          src={c.artworkUrl || '/images/default-player.svg'}
                          alt={c.playerName}
                          className="w-9 h-9 rounded-sm object-cover object-top"
                        />
                        <span className="text-[10px] font-mono truncate w-full mt-0.5">
                          {c.displayName}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'STATS' && (
            <div className="space-y-gutter-lg">
              <LevelProgressionPanel
                xp={dash.xp}
                level={dash.level}
                claimedLevelRewards={dash.claimedLevelRewards ?? []}
                onClaimLevel={onClaimLevel}
              />

              <div>
                <h3 className="font-headline text-headline-sm mb-gutter-sm">Career Statistics</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
                  {[
                    ['Total Matches', dash.totalMatches],
                    ['Wins', dash.wins],
                    ['Losses', dash.losses],
                    ['Win Rate', `${dash.winRate}%`],
                    ['Current Streak', dash.currentStreak],
                    ['Best Streak', dash.bestStreak],
                    ['Ranked Rating', dash.rating],
                    ['Royale Coins', dash.coins],
                  ].map(([label, val]) => (
                    <div key={String(label)} className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low">
                      <span className="text-label-sm text-secondary-text block">{label}</span>
                      <span className="font-mono text-mono-lg font-bold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-headline text-headline-sm mb-gutter-sm">Achievements</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  {achievementsRes?.map((a) => (
                    <div
                      key={a._id}
                      className={`p-gutter-md rounded border flex items-center justify-between gap-gutter-sm ${
                        a.completed
                          ? 'border-success bg-light-surface'
                          : 'border-light-outline-variant bg-light-surface-container-low'
                      }`}
                    >
                      <div>
                        <p className="font-headline text-label-lg">{a.title}</p>
                        <p className="text-body-sm text-secondary-text">{a.description}</p>
                      </div>
                      <div className="text-right font-mono text-body-sm shrink-0">
                        <span className="block text-royal-gold font-bold">+{a.rewardCoins}</span>
                        <span>
                          {a.progress}/{a.targetCount}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'TEAMS' && (
            <div className="space-y-gutter-md">
              <p className="text-body-md">
                Manage your 5–20 card custom squads in the Deck Builder.
              </p>
              <Link
                href="/deck-builder"
                onClick={onClose}
                className="inline-block px-gutter-lg py-gutter-sm rounded bg-royal-gold font-label font-semibold"
              >
                Open Deck Builder →
              </Link>
            </div>
          )}

          {activeTab === 'SOCIAL' && (
            <div className="space-y-gutter-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-sm">Friends List</h3>
                <Link href="/friends" onClick={onClose} className="text-label-sm text-info hover:underline">
                  Manage Friends →
                </Link>
              </div>
              {friendsRes?.friends && friendsRes.friends.length > 0 ? (
                friendsRes.friends.map((f) => (
                  <div key={f._id} className="p-gutter-sm rounded border border-light-outline-variant flex justify-between">
                    <span>{f.username}</span>
                    <span className="font-mono text-body-sm">LVL {f.level}</span>
                  </div>
                ))
              ) : (
                <p className="text-body-sm text-secondary-text">No friends connected yet.</p>
              )}
            </div>
          )}

          {activeTab === 'INBOX' && (
            <div className="space-y-gutter-sm">
              <h3 className="font-headline text-headline-sm">Notifications Inbox</h3>
              {inboxRes && inboxRes.length > 0 ? (
                inboxRes.slice(0, 6).map((n) => (
                  <div key={n._id} className="p-gutter-sm rounded border border-light-outline-variant">
                    <p className="font-semibold text-body-sm">{n.title}</p>
                    <p className="text-body-sm text-secondary-text">{n.body}</p>
                  </div>
                ))
              ) : (
                <p className="text-body-sm text-secondary-text">Inbox is empty.</p>
              )}
            </div>
          )}

          {activeTab === 'SETTINGS' && (
            <div className="space-y-gutter-md">
              <p className="text-body-md">
                Update your password, review session security, or sign out of your account.
              </p>
              <div className="flex flex-wrap gap-gutter-md">
                <Link
                  href="/settings"
                  onClick={onClose}
                  className="inline-block px-gutter-lg py-gutter-sm rounded bg-royal-gold font-label font-semibold"
                >
                  Open Full Settings →
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
                    setUser(null);
                    onClose();
                    router.push('/login');
                  }}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-error-crimson font-label font-semibold"
                >
                  <span className="material-symbols-outlined text-body-md">logout</span>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

