'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type {
  AIDifficulty,
  CompetitionCategory,
  CricketFormat,
  PlayerRole,
  SanitizedMatchState,
} from '@wicket-royale/shared-types';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

const COUNTRIES = [
  'IND', 'AUS', 'ENG', 'NZ', 'RSA', 'SL', 'AFG', 'WI',
  'ZIM', 'IRE', 'NED', 'SCO', 'NEP', 'UAE', 'USA', 'CAN', 'NAM', 'OMA',
];

export default function PlayPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const pushToast = useAppStore((s) => s.pushToast);

  const [format, setFormat] = useState<CricketFormat>('ODI');
  const [deckSize, setDeckSize] = useState<5 | 10 | 15 | 20>(10);
  const [difficulty, setDifficulty] = useState<AIDifficulty>('MEDIUM');
  const [battlePreset, setBattlePreset] = useState<
    | 'STANDARD'
    | 'LEGENDS'
    | 'MODERN_ERA'
    | 'COUNTRY_VS_COUNTRY'
    | 'BATSMAN'
    | 'BOWLER'
    | 'ALL_ROUNDER'
    | 'WICKETKEEPER'
    | 'WOMENS'
  >('STANDARD');
  const [playerCountry, setPlayerCountry] = useState('IND');
  const [opponentCountry, setOpponentCountry] = useState('AUS');
  const [loading, setLoading] = useState(false);

  async function ensureSession() {
    if (user) return true;
    try {
      const res = await apiFetch<{ user: NonNullable<typeof user> }>('/auth/guest', {
        method: 'POST',
      });
      setUser(res.user);
      return true;
    } catch (err) {
      pushToast('error', (err as Error).message);
      return false;
    }
  }

  async function startComputerMatch(isTutorial = false) {
    setLoading(true);
    try {
      const ok = await ensureSession();
      if (!ok) return;

      const competitionCategory: CompetitionCategory | undefined =
        battlePreset === 'WOMENS' ? 'WOMENS' : 'MENS';
      const roleFilter: PlayerRole | undefined =
        battlePreset === 'BATSMAN' ||
        battlePreset === 'BOWLER' ||
        battlePreset === 'ALL_ROUNDER' ||
        battlePreset === 'WICKETKEEPER'
          ? battlePreset
          : undefined;

      const match = await apiFetch<SanitizedMatchState>('/matches/practice', {
        method: 'POST',
        body: JSON.stringify({
          format,
          deckSize: isTutorial ? 5 : deckSize,
          difficulty: isTutorial ? 'EASY' : difficulty,
          isTutorial,
          turnTimerSeconds: isTutorial ? 0 : 25,
          competitionCategory: isTutorial ? undefined : competitionCategory,
          roleFilter,
          legendsOnly: battlePreset === 'LEGENDS',
          modernEraOnly: battlePreset === 'MODERN_ERA',
          playerCountry: battlePreset === 'COUNTRY_VS_COUNTRY' ? playerCountry : undefined,
          opponentCountry: battlePreset === 'COUNTRY_VS_COUNTRY' ? opponentCountry : undefined,
        }),
      });
      router.push(`/battle/${match.matchId}`);
    } catch (err) {
      pushToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell breadcrumb="Play">
      <div>
        <h1 className="font-headline text-headline-lg">Select Game Mode</h1>
        <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Battle with verified international cricket cards across Men&apos;s &amp; Women&apos;s pools, Country vs Country, Legends, and Role-specific duels.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        {/* Practice Arena & Real-Player Mode Config */}
        <section className="lg:col-span-7 p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-royal-gold/60 space-y-gutter-lg">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-label-sm text-royal-gold uppercase">Verified Real-Player Pool</span>
              <h2 className="font-headline text-headline-md mt-1">Tactical Arena (vs AI)</h2>
            </div>
            <span className="material-symbols-outlined text-royal-gold text-display-md">sports_cricket</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label className="block text-label-md mb-1">Battle Mode</label>
              <select
                value={battlePreset}
                onChange={(e) => setBattlePreset(e.target.value as typeof battlePreset)}
                className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              >
                <option value="STANDARD">International Battle (Men&apos;s)</option>
                <option value="WOMENS">Women&apos;s International Cricket</option>
                <option value="LEGENDS">Legends Battle (Retired Icons)</option>
                <option value="MODERN_ERA">Modern Era Battle (2012+)</option>
                <option value="COUNTRY_VS_COUNTRY">Country vs Country</option>
                <option value="BATSMAN">Batsmen Battle</option>
                <option value="BOWLER">Bowlers Battle</option>
                <option value="ALL_ROUNDER">All-Rounders Battle</option>
                <option value="WICKETKEEPER">Wicketkeepers Battle</option>
              </select>
            </div>

            <div>
              <label className="block text-label-md mb-1">Cricket Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as CricketFormat)}
                className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              >
                <option value="ODI">ODI International</option>
                <option value="TEST">Test Cricket</option>
                <option value="T20I">T20 International</option>
              </select>
            </div>

            <div>
              <label className="block text-label-md mb-1">Deck Size</label>
              <select
                value={deckSize}
                onChange={(e) => setDeckSize(Number(e.target.value) as 5 | 10 | 15 | 20)}
                className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              >
                <option value={5}>5 Cards Each (2m Match Timer)</option>
                <option value={10}>10 Cards Each (3m Match Timer)</option>
                <option value={15}>15 Cards Each (5m Match Timer)</option>
                <option value={20}>20 Cards Each (6m Match Timer)</option>
              </select>
            </div>

            <div>
              <label className="block text-label-md mb-1">AI Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as AIDifficulty)}
                className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
                <option value="EXPERT">Expert</option>
              </select>
            </div>
          </div>

          {battlePreset === 'COUNTRY_VS_COUNTRY' && (
            <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs border-t border-light-outline-variant">
              <div>
                <label className="block text-label-md mb-1">Your Country</label>
                <select
                  value={playerCountry}
                  onChange={(e) => setPlayerCountry(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant text-body-md"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-label-md mb-1">Opponent Country</label>
                <select
                  value={opponentCountry}
                  onChange={(e) => setOpponentCountry(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant text-body-md"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-gutter-md pt-gutter-sm">
            <button
              type="button"
              disabled={loading}
              onClick={() => startComputerMatch(false)}
              className="px-gutter-xl py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold text-label-lg hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Starting Match...' : 'Start Battle'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => startComputerMatch(true)}
              className="px-gutter-xl py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant font-label font-semibold text-label-lg hover:border-royal-gold disabled:opacity-50"
            >
              Interactive Tutorial (5 Cards)
            </button>
          </div>
        </section>

        {/* Online & Private Links */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-gutter-sm">
            <span className="text-label-sm text-success uppercase">Live Matchmaking</span>
            <h2 className="font-headline text-headline-sm">Quick Play &amp; Ranked Battle</h2>
            <p className="text-body-sm text-secondary-text">
              Face real players in real-time Socket.IO trump battles. Ranked matches update your Season 4 rating.
            </p>
            <Link
              href="/multiplayer"
              className="inline-block mt-2 px-gutter-lg py-gutter-sm rounded bg-stadium-green text-primary-text font-label font-semibold text-label-md"
            >
              Enter Matchmaking Queue →
            </Link>
          </div>

          <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-gutter-sm">
            <span className="text-label-sm text-royal-gold uppercase">Friends &amp; Custom Rules</span>
            <h2 className="font-headline text-headline-sm">Private Rooms</h2>
            <p className="text-body-sm text-secondary-text">
              Create a room with custom deck sizes, country/rarity filters, and share the 6-character code.
            </p>
            <Link
              href="/rooms"
              className="inline-block mt-2 px-gutter-lg py-gutter-sm rounded bg-dark-surface-container-high border border-royal-gold font-label font-semibold text-label-md"
            >
              Open Private Rooms →
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
