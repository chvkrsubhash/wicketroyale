'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { RANK_TIERS, getRankTierForRating } from '@wicket-royale/game-config';
import { apiFetch } from '@/lib/api';
import { StadiumArenaBackground } from '@/components/brand/StadiumArenaBackground';
import { RankEmblem } from '@/components/progression/RankEmblem';

interface LeaguesDashboardDTO {
  username: string;
  rating: number;
  rankTier: string;
  level: number;
}

export default function RankedLeaguesPage() {
  const { data: dash, isLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => apiFetch<LeaguesDashboardDTO>('/users/me/dashboard'),
  });

  const trophies = dash?.rating ?? 0;
  const currentTier = getRankTierForRating(trophies);
  const currentIdx = RANK_TIERS.findIndex((t) => t.slug === currentTier.slug);
  const nextTier = currentIdx >= 0 && currentIdx < RANK_TIERS.length - 1 ? RANK_TIERS[currentIdx + 1] : null;
  const trophiesToNext = nextTier ? Math.max(0, nextTier.minRating - trophies) : 0;

  return (
    <div className="relative min-h-screen text-[#0F172A]">
      <StadiumArenaBackground />
      <div className="relative z-10 mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
        <div className="rounded-xl border-2 border-[#B8860B] bg-white/95 p-4 shadow-md flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#166534] hover:underline"
            >
              ← Back to Main Lobby
            </Link>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-[#0F172A]">
              Ranked Leagues Roadmap
            </h1>
            <p className="text-xs text-[#334155] font-medium">
              Climb from Gully League to Legends by winning Ranked Battles and earning Trophies.
            </p>
          </div>
        </div>

        {/* Current Standing Banner */}
        <div className="rounded-xl border-2 border-[#B8860B] bg-white p-5 shadow-sm">
          {isLoading ? (
            <div className="text-xs font-semibold text-slate-500">Loading your trophy standing...</div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <RankEmblem tier={currentTier} size="xl" />
                <div>
                  <span className="inline-block rounded bg-[#FEF9E7] border border-[#B8860B]/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B8860B]">
                    Current League
                  </span>
                  <h2 className="mt-1 text-xl font-black text-slate-900">{currentTier.name}</h2>
                  <p className="text-xs text-slate-600">{currentTier.description}</p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200">
                <div className="text-left sm:text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Current Trophies
                  </div>
                  <div className="text-2xl font-black text-[#B8860B]">
                    🏆 {trophies.toLocaleString()}
                  </div>
                </div>

                {nextTier ? (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-right">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#166534]">
                      Promotion Target
                    </div>
                    <div className="text-xs font-black text-slate-900">
                      {nextTier.minRating.toLocaleString()} Trophies ({trophiesToNext.toLocaleString()} needed for {nextTier.name})
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg bg-[#FEF9E7] border border-[#B8860B]/40 px-3 py-1.5 text-right">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#B8860B]">
                      Apex Tier Reached
                    </div>
                    <div className="text-xs font-black text-slate-900">
                      You are in the Legends League!
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 7-Tier Progressive Hierarchy */}
        <div className="space-y-3">
          {RANK_TIERS.map((tier, idx) => {
            const isCurrent = tier.slug === currentTier.slug;
            const isUnlocked = trophies >= tier.minRating;
            const rangeText =
              tier.maxRating === null || tier.maxRating >= 99999
                ? `${tier.minRating.toLocaleString()}+ Trophies`
                : `${tier.minRating.toLocaleString()} – ${tier.maxRating.toLocaleString()} Trophies`;

            return (
              <div
                key={tier.slug}
                className={`rounded-xl border p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isCurrent
                    ? 'border-2 border-[#B8860B] bg-[#FEF9E7]/40 shadow-sm'
                    : isUnlocked
                    ? 'border-emerald-200 bg-white'
                    : 'border-slate-200 bg-white opacity-85'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-black text-slate-600 border border-slate-200">
                    {idx + 1}
                  </div>
                  <RankEmblem tier={tier} size="lg" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-slate-900">{tier.name}</h3>
                      {isCurrent && (
                        <span className="rounded bg-[#B8860B] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          Your Tier
                        </span>
                      )}
                      {!isCurrent && isUnlocked && (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#166534]">
                          Unlocked
                        </span>
                      )}
                      {!isUnlocked && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                          Locked
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{tier.description}</p>
                  </div>
                </div>

                <div className="sm:text-right shrink-0 pl-11 sm:pl-0">
                  <div className="text-xs font-black text-slate-900">{rangeText}</div>
                  {!isUnlocked && (
                    <div className="mt-0.5 text-[11px] font-semibold text-[#166534]">
                      +{(tier.minRating - trophies).toLocaleString()} trophies to promote
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

