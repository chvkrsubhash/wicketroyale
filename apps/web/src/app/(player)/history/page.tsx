'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface MatchItem {
  matchId: string;
  mode: string;
  state: string;
  totalRounds: number;
  winnerId: string | null;
  endReason: string | null;
  rules: { format: string; deckSize: number };
  participants: { userId: string; username: string; finalCardCount: number }[];
  createdAt: string;
}

export default function HistoryPage() {
  const user = useAppStore((s) => s.user);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

  const { data: matches } = useQuery({
    queryKey: ['match-history'],
    queryFn: () => apiFetch<MatchItem[]>('/matches?limit=30'),
  });

  const { data: rounds } = useQuery({
    queryKey: ['match-rounds', selectedMatchId],
    enabled: Boolean(selectedMatchId),
    queryFn: () =>
      apiFetch<
        {
          roundNumber: number;
          selectedStat: string;
          player1Value: number | null;
          player2Value: number | null;
          outcome: string;
        }[]
      >(`/matches/${selectedMatchId}/rounds`),
  });

  return (
    <AppShell breadcrumb="Match History">
      <div>
        <h1 className="font-headline text-headline-lg">Match History</h1>
        <p className="text-body-md text-secondary-text">
          Review completed battles and inspect round-by-round statistic comparisons.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        <div className="lg:col-span-7 overflow-x-auto rounded-md border border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-dark-outline-variant bg-dark-surface-container text-label-sm text-secondary-text">
                <th className="px-gutter-md py-gutter-sm">Match</th>
                <th className="px-gutter-md py-gutter-sm">Opponent</th>
                <th className="px-gutter-md py-gutter-sm">Mode</th>
                <th className="px-gutter-md py-gutter-sm">Result</th>
                <th className="px-gutter-md py-gutter-sm text-right">Rounds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-outline-variant text-body-sm">
              {matches?.map((m) => {
                const opp = m.participants.find((p) => p.userId !== user?.id);
                const won = m.winnerId === user?.id;
                const draw = m.winnerId === null;
                return (
                  <tr
                    key={m.matchId}
                    onClick={() => setSelectedMatchId(m.matchId)}
                    className="cursor-pointer hover:bg-dark-surface-container"
                  >
                    <td className="px-gutter-md py-gutter-md font-mono text-royal-gold">
                      #{m.matchId}
                    </td>
                    <td className="px-gutter-md py-gutter-md font-medium">
                      {opp?.username ?? 'Opponent'}
                    </td>
                    <td className="px-gutter-md py-gutter-md text-secondary-text">
                      {m.mode} • {m.rules?.format}
                    </td>
                    <td className="px-gutter-md py-gutter-md">
                      {m.state !== 'MATCH_COMPLETED'
                        ? 'In Progress'
                        : won
                        ? 'Victory'
                        : draw
                        ? 'Draw'
                        : 'Defeat'}
                    </td>
                    <td className="px-gutter-md py-gutter-md text-right font-mono tabular-nums">
                      {m.totalRounds}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <aside className="lg:col-span-5 p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-md">
          <h2 className="font-headline text-headline-sm">
            {selectedMatchId ? `Round Replay (#${selectedMatchId})` : 'Select a match to inspect rounds'}
          </h2>
          <div className="space-y-1.5 max-h-96 overflow-y-auto font-mono text-body-sm">
            {rounds?.map((r) => (
              <div
                key={r.roundNumber}
                className="p-gutter-sm rounded bg-dark-surface-container flex items-center justify-between"
              >
                <span>
                  R{r.roundNumber}: {r.selectedStat}
                </span>
                <span className="text-royal-gold">
                  {r.player1Value ?? 'N/A'} vs {r.player2Value ?? 'N/A'} ({r.outcome})
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

