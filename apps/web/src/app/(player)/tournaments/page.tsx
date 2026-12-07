'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface TournamentDTO {
  _id: string;
  title: string;
  description: string;
  format: string;
  deckSize: number;
  maxParticipants: number;
  rewardCoinsFirst: number;
  status: string;
  startsAt: string;
  participants: { userId: string; username: string }[];
}

export default function TournamentsPage() {
  const queryClient = useQueryClient();
  const user = useAppStore((s) => s.user);
  const pushToast = useAppStore((s) => s.pushToast);

  const { data: tournaments } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => apiFetch<TournamentDTO[]>('/tournaments'),
  });

  async function handleRegister(id: string) {
    try {
      await apiFetch(`/tournaments/${id}/register`, { method: 'POST' });
      pushToast('success', 'Registered for tournament!');
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  return (
    <AppShell breadcrumb="Tournaments">
      <div>
        <h1 className="font-headline text-headline-lg">Competitive Tournaments</h1>
        <p className="text-body-md text-secondary-text">
          Single-elimination brackets with virtual Royale Coin prizes.
        </p>
      </div>

      {!tournaments || tournaments.length === 0 ? (
        <div className="p-gutter-xl rounded-md bg-dark-surface-container-low border border-dark-outline-variant text-secondary-text">
          No upcoming tournaments scheduled right now. Check back soon!
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {tournaments.map((t) => {
            const registered = t.participants.some((p) => p.userId === user?.id);
            return (
              <article
                key={t._id}
                className="p-gutter-lg rounded-md bg-dark-surface-container-low border border-royal-gold/60 flex flex-col justify-between gap-gutter-md"
              >
                <div className="space-y-gutter-xs">
                  <span className="text-label-sm text-royal-gold uppercase">{t.status}</span>
                  <h2 className="font-headline text-headline-md">{t.title}</h2>
                  <p className="text-body-sm text-secondary-text">
                    {t.format} • {t.deckSize} Cards • {t.participants.length}/{t.maxParticipants} Players
                  </p>
                  <p className="font-mono text-mono-md text-royal-gold">
                    1st Prize: {t.rewardCoinsFirst} Coins
                  </p>
                </div>
                <button
                  type="button"
                  disabled={registered || t.status !== 'REGISTRATION_OPEN'}
                  onClick={() => handleRegister(t._id)}
                  className="w-full py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold disabled:opacity-40"
                >
                  {registered ? 'Registered' : 'Register Squad'}
                </button>
              </article>
            );
          })}
        </section>
      )}
    </AppShell>
  );
}

