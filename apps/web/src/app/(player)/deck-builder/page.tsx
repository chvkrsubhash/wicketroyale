'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { CricketCardDTO, CricketFormat } from '@wicket-royale/shared-types';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch, apiFetchWithMeta } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface CollectionCard extends CricketCardDTO {
  owned: boolean;
}
interface DeckDTO {
  _id: string;
  name: string;
  format: CricketFormat;
  cardIds: string[];
}

export default function DeckBuilderPage() {
  const queryClient = useQueryClient();
  const pushToast = useAppStore((s) => s.pushToast);

  const [name, setName] = useState('');
  const [format, setFormat] = useState<CricketFormat>('T20I');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { data: colRes } = useQuery({
    queryKey: ['collection'],
    queryFn: () => apiFetchWithMeta<CollectionCard[]>('/collection'),
  });
  const { data: decks } = useQuery({
    queryKey: ['decks'],
    queryFn: () => apiFetch<DeckDTO[]>('/decks'),
  });

  const ownedCards = (colRes?.data ?? []).filter((c) => c.owned);

  function toggleCard(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 20
        ? [...prev, id]
        : prev
    );
  }

  async function saveDeck(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length < 5) {
      pushToast('error', 'Select at least 5 owned cards for a custom deck.');
      return;
    }
    try {
      await apiFetch('/decks', {
        method: 'POST',
        body: JSON.stringify({ name, format, cardIds: selectedIds }),
      });
      pushToast('success', 'Custom deck saved!');
      setName('');
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['decks'] });
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  async function deleteDeck(id: string) {
    await apiFetch(`/decks/${id}`, { method: 'DELETE' });
    queryClient.invalidateQueries({ queryKey: ['decks'] });
    pushToast('info', 'Deck deleted.');
  }

  return (
    <AppShell breadcrumb="Deck Builder">
      <div>
        <h1 className="font-headline text-headline-lg">Custom Deck Builder</h1>
        <p className="text-body-md text-secondary-text">
          Assemble 5 to 20 owned cards for Custom Battles. Standard Ranked matches use fair random pools.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        <form
          onSubmit={saveDeck}
          className="lg:col-span-5 p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-md"
        >
          <h2 className="font-headline text-headline-sm">Create New Deck</h2>
          <div>
            <label className="block text-label-md mb-1">Deck Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. T20 Pace Attack"
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as CricketFormat)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant"
            >
              <option value="T20I">T20I</option>
              <option value="ODI">ODI</option>
              <option value="TEST">Test</option>
            </select>
          </div>
          <p className="font-mono text-mono-md text-royal-gold">
            Selected Cards: {selectedIds.length} / 20 (min 5)
          </p>
          <button
            type="submit"
            className="w-full py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold"
          >
            Save Deck
          </button>

          <div className="pt-gutter-md border-t border-dark-outline-variant space-y-gutter-sm">
            <h3 className="font-headline text-headline-sm">Saved Decks</h3>
            {decks?.map((d) => (
              <div
                key={d._id}
                className="p-gutter-sm rounded bg-dark-surface-container flex items-center justify-between"
              >
                <div>
                  <p className="font-medium">{d.name}</p>
                  <p className="text-body-sm text-secondary-text">
                    {d.format} • {d.cardIds.length} cards
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteDeck(d._id)}
                  className="text-dark-error text-label-sm"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </form>

        <section className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md content-start">
          {ownedCards.map((c) => {
            const active = selectedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCard(c.id)}
                className={`p-gutter-md rounded-md border text-left flex items-center justify-between ${
                  active
                    ? 'border-royal-gold bg-royal-gold/15'
                    : 'border-dark-outline-variant bg-dark-surface-container-low'
                }`}
              >
                <div>
                  <p className="font-headline text-headline-sm">{c.playerName}</p>
                  <p className="text-body-sm text-secondary-text">
                    {c.format} • {c.rarity}
                  </p>
                </div>
                <span className="font-mono text-mono-lg text-royal-gold">{c.overallRating}</span>
              </button>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}

