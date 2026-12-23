'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { CricketCardDTO } from '@wicket-royale/shared-types';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { CricketCard } from '@/components/cards/CricketCard';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch, apiFetchWithMeta } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface CollectionCard extends CricketCardDTO {
  owned: boolean;
  quantity: number;
  favourite: boolean;
}

export default function CollectionPage() {
  const queryClient = useQueryClient();
  const pushToast = useAppStore((s) => s.pushToast);

  const [search, setSearch] = useState('');
  const [format, setFormat] = useState('ALL');
  const [role, setRole] = useState('ALL');
  const [rarity, setRarity] = useState('ALL');
  const [selectedCard, setSelectedCard] = useState<CollectionCard | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    meta: { hasRetryCard: true },
    queryKey: ['collection'],
    queryFn: () => apiFetchWithMeta<CollectionCard[]>('/collection'),
  });

  const cards = data?.data ?? [];
  const ownedCount = Number(data?.meta?.ownedCount ?? 0);
  const totalCount = Number(data?.meta?.totalCount ?? cards.length);
  const pct = totalCount > 0 ? ((ownedCount / totalCount) * 100).toFixed(1) : '0.0';

  const filtered = cards.filter((c) => {
    if (format !== 'ALL' && c.format !== format) return false;
    if (role !== 'ALL' && c.role !== role) return false;
    if (rarity !== 'ALL' && c.rarity !== rarity) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (
        !c.playerName.toLowerCase().includes(q) &&
        !c.country.toLowerCase().includes(q) &&
        !c.serialCode.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  async function toggleFavourite(card: CollectionCard) {
    try {
      await apiFetch(`/collection/${card.id}/favourite`, {
        method: card.favourite ? 'DELETE' : 'POST',
      });
      queryClient.invalidateQueries({ queryKey: ['collection'] });
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  return (
    <AppShell breadcrumb="Card Collection">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg">Card Collection</h1>
          <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {ownedCount} of {totalCount} cards unlocked across Test, ODI, and T20I formats.
          </p>
        </div>
        <div className="w-full md:w-72 p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex justify-between text-label-md mb-1.5">
            <span>Completion</span>
            <span className="font-mono text-royal-gold tabular-nums">{pct}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div className="h-full bg-royal-gold" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </section>

      <section className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center gap-gutter-md">
        <div className="relative flex-1 min-w-[220px]">
          <span className="material-symbols-outlined absolute left-gutter-md top-2.5 text-secondary-text text-body-lg pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player, country, or card #..."
            className="w-full pl-10 pr-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant text-body-md"
          />
        </div>
        <select
          aria-label="Filter by format"
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant text-body-md"
        >
          <option value="ALL">All Formats</option>
          <option value="T20I">T20I</option>
          <option value="ODI">ODI</option>
          <option value="TEST">Test</option>
        </select>
        <select
          aria-label="Filter by role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant text-body-md"
        >
          <option value="ALL">All Roles</option>
          <option value="BATSMAN">Batsman</option>
          <option value="BOWLER">Bowler</option>
          <option value="ALL_ROUNDER">All-rounder</option>
          <option value="WICKETKEEPER">Wicketkeeper</option>
        </select>
        <select
          aria-label="Filter by rarity"
          value={rarity}
          onChange={(e) => setRarity(e.target.value)}
          className="px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant text-body-md"
        >
          <option value="ALL">All Rarities</option>
          <option value="MYTHIC">Mythic</option>
          <option value="LEGENDARY">Legendary</option>
          <option value="EPIC">Epic</option>
          <option value="RARE">Rare</option>
          <option value="COMMON">Common</option>
        </select>
      </section>

      {isLoading || error ? (
        <WicketRoyaleLoader
          fullScreen={false}
          message="Loading Cricket Card Database..."
          subMessage="Fetching verified international player cards and statistics"
          error={error ? (error as Error).message : null}
          onRetry={() => void refetch()}
        />
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {filtered.slice(0, 48).map((card) => (
            <CricketCard
              key={card.id}
              card={card}
              locked={!card.owned}
              favourite={card.favourite}
              onClick={() => setSelectedCard(card)}
              onToggleFavourite={card.owned ? () => toggleFavourite(card) : undefined}
            />
          ))}
        </section>
      )}

      {/* Card Detail Modal */}
      {selectedCard && (
        <div
          className="fixed inset-0 z-50 bg-midnight-navy/80 flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedCard(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-royal-gold p-gutter-xl space-y-gutter-md"
          >
            <div className="flex items-start justify-between gap-gutter-md">
              <div>
                <span className="font-mono text-mono-sm text-royal-gold">
                  {selectedCard.serialCode} • {selectedCard.format} • {selectedCard.edition}
                </span>
                <h2 className="font-headline text-headline-md mt-1">{selectedCard.playerName}</h2>
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedCard.country} ({selectedCard.countryCode}) • {selectedCard.role.replace('_', ' ')}{selectedCard.era && ` • ${selectedCard.era}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                aria-label="Close card details"
                className="p-1 rounded hover:bg-dark-surface-container"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm font-mono text-body-sm tabular-nums">
              {[
                ['Matches', selectedCard.stats.matches],
                ['Runs ▲', selectedCard.stats.runs],
                ['Highest Score ▲', selectedCard.stats.highestScore],
                ['Bat Avg ▲', selectedCard.stats.battingAverage],
                ['Strike Rate ▲', selectedCard.stats.battingStrikeRate],
                ['100s / 50s', `${selectedCard.stats.centuries ?? 0} / ${selectedCard.stats.halfCenturies ?? 0}`],
                ['Wickets ▲', selectedCard.stats.wickets],
                ['Bowl Avg ▼', selectedCard.stats.bowlingAverage],
                ['Economy ▼', selectedCard.stats.bowlingEconomy],
                ['Catches ▲', selectedCard.stats.catches],
                ['Stumpings ▲', selectedCard.stats.stumpings],
                ['OVR Rating', selectedCard.overallRating],
              ].map(([label, val]) => (
                <div
                  key={String(label)}
                  className="p-gutter-sm rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <span className="block text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-body">
                    {label}
                  </span>
                  <span className="font-bold text-royal-gold">{val ?? 'N/A'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

