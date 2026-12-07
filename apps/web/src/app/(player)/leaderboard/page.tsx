'use client';

import { useQuery } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { apiFetch } from '@/lib/api';

interface LeaderboardRow {
  rank: number;
  username: string;
  countryCode: string;
  rating: number;
  tier: string;
  rankedMatches: number;
  wins: number;
  winRate: number;
}

export default function LeaderboardPage() {
  const { data: rows, isLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => apiFetch<LeaderboardRow[]>('/leaderboard?limit=50'),
  });

  return (
    <AppShell breadcrumb="Leaderboard">
      <div>
        <h1 className="font-headline text-headline-lg">Global Royal Ladder</h1>
        <p className="text-body-md text-secondary-text">
          Season 4 Elo rankings across all registered competitors.
        </p>
      </div>

      <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-dark-outline-variant bg-dark-surface-container text-label-md text-secondary-text">
              <th className="px-gutter-lg py-gutter-md">Rank</th>
              <th className="px-gutter-lg py-gutter-md">Player</th>
              <th className="px-gutter-lg py-gutter-md">Tier</th>
              <th className="px-gutter-lg py-gutter-md text-right">Ranked Matches</th>
              <th className="px-gutter-lg py-gutter-md text-right">Rating</th>
              <th className="px-gutter-lg py-gutter-md text-right">Win %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-outline-variant">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-gutter-lg py-gutter-xl text-center text-secondary-text">
                  <WicketRoyaleLoader fullScreen={false} message="Loading leaderboard…" />
                </td>
              </tr>
            ) : (
              rows?.map((r) => (
                <tr key={r.username}>
                  <td className="px-gutter-lg py-gutter-md font-mono text-royal-gold tabular-nums">
                    #{String(r.rank).padStart(2, '0')}
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-medium">
                    {r.username} <span className="text-body-sm text-secondary-text">• {r.countryCode}</span>
                  </td>
                  <td className="px-gutter-lg py-gutter-md">
                    <span className="px-gutter-sm py-0.5 rounded-sm bg-royal-gold/20 border border-royal-gold text-label-sm text-royal-gold">
                      {r.tier}
                    </span>
                  </td>
                  <td className="px-gutter-lg py-gutter-md text-right font-mono tabular-nums">
                    {r.rankedMatches}
                  </td>
                  <td className="px-gutter-lg py-gutter-md text-right font-mono tabular-nums font-bold">
                    {r.rating.toLocaleString()}
                  </td>
                  <td className="px-gutter-lg py-gutter-md text-right font-mono tabular-nums text-success">
                    {r.winRate}%
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}

