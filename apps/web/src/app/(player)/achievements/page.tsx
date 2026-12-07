'use client';

import { useQuery } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';

interface AchievementDTO {
  _id: string;
  code: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  targetCount: number;
  progress: number;
  completed: boolean;
}

export default function AchievementsPage() {
  const { data } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => apiFetch<AchievementDTO[]>('/achievements'),
  });

  return (
    <AppShell breadcrumb="Achievements">
      <div>
        <h1 className="font-headline text-headline-lg">Achievements &amp; Milestones</h1>
        <p className="text-body-md text-secondary-text">
          Earn Royale Coins and XP as you master formats and climb the ladder.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
        {data?.map((a) => (
          <article
            key={a._id}
            className={`p-gutter-lg rounded-md border space-y-gutter-sm ${
              a.completed
                ? 'bg-stadium-green/20 border-success'
                : 'bg-dark-surface-container-low border-dark-outline-variant'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-headline text-headline-sm">{a.title}</span>
              <span className="font-mono text-mono-sm text-royal-gold">
                +{a.rewardCoins} Coins
              </span>
            </div>
            <p className="text-body-sm text-secondary-text">{a.description}</p>
            <p className="font-mono text-mono-sm tabular-nums">
              Progress: {a.progress} / {a.targetCount}
            </p>
          </article>
        ))}
      </section>
    </AppShell>
  );
}

