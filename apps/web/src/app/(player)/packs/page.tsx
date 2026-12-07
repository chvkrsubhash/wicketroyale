'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { CricketCardDTO } from '@wicket-royale/shared-types';
import { CricketCard } from '@/components/cards/CricketCard';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface PackDTO {
  _id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  costCoins: number;
  cardsPerPack: number;
  probabilities: Record<string, number>;
}

export default function PacksPage() {
  const queryClient = useQueryClient();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const pushToast = useAppStore((s) => s.pushToast);
  const [openedCards, setOpenedCards] = useState<CricketCardDTO[]>([]);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const { data: packs } = useQuery({
    queryKey: ['packs'],
    queryFn: () => apiFetch<PackDTO[]>('/packs'),
  });

  async function handleOpenPack(pack: PackDTO) {
    setOpeningId(pack._id);
    try {
      const res = await apiFetch<{ balance: number; cards: CricketCardDTO[] }>(
        `/packs/${pack._id}/open`,
        {
          method: 'POST',
          headers: { 'x-idempotency-key': `${pack._id}-${Date.now()}` },
        }
      );
      setOpenedCards(res.cards);
      if (user) {
        setUser({ ...user, coins: res.balance });
      }
      pushToast('success', `Opened ${pack.name}! ${res.cards.length} cards added to your collection.`);
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['collection'] });
    } catch (err) {
      pushToast('error', (err as Error).message);
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <AppShell breadcrumb="Card Packs">
      <div>
        <h1 className="font-headline text-headline-lg">Virtual Card Packs</h1>
        <p className="text-body-md text-secondary-text">
          Unlock new cricket cards using Royale Coins earned from matches, challenges, and tournaments.
        </p>
      </div>

      {openedCards.length > 0 && (
        <section className="p-gutter-xl rounded-md bg-stadium-green/20 border border-royal-gold space-y-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-royal-gold">Pack Reveal!</h2>
            <button
              type="button"
              onClick={() => setOpenedCards([])}
              className="text-label-md text-secondary-text hover:text-primary-text"
            >
              Clear
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
            {openedCards.map((c, idx) => (
              <CricketCard key={`${c.id}-${idx}`} card={c} />
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        {packs?.map((pack) => (
          <article
            key={pack._id}
            className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-royal-gold/60 p-gutter-lg flex flex-col justify-between gap-gutter-md"
          >
            <div className="space-y-gutter-sm">
              <span className="text-label-sm text-royal-gold uppercase">{pack.category}</span>
              <h2 className="font-headline text-headline-md">{pack.name}</h2>
              <p className="text-body-sm text-secondary-text">{pack.description}</p>
              <div className="pt-gutter-sm border-t border-dark-outline-variant text-body-sm font-mono space-y-1">
                {Object.entries(pack.probabilities).map(([r, pct]) => (
                  <div key={r} className="flex justify-between">
                    <span className="text-secondary-text">{r}</span>
                    <span>{pct}%</span>
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              disabled={openingId === pack._id}
              onClick={() => handleOpenPack(pack)}
              className="w-full py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold disabled:opacity-50"
            >
              {openingId === pack._id ? 'Opening...' : `Open Pack (${pack.costCoins} Coins)`}
            </button>
          </article>
        ))}
      </section>
    </AppShell>
  );
}

