'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CricketCardDTO } from '@wicket-royale/shared-types';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function AdminCardsPage() {
  const queryClient = useQueryClient();
  const pushToast = useAppStore((s) => s.pushToast);

  const { data: cards } = useQuery({
    queryKey: ['admin-cards'],
    queryFn: () => apiFetch<CricketCardDTO[]>('/cards?limit=60'),
  });

  async function togglePublish(c: CricketCardDTO) {
    await apiFetch(`/admin/cards/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ published: !c.published }),
    });
    pushToast('info', `Updated ${c.serialCode}`);
    queryClient.invalidateQueries({ queryKey: ['admin-cards'] });
  }

  return (
    <AdminShell title="Card Management">
      <div className="overflow-x-auto rounded-md border border-dark-outline-variant bg-dark-surface-container-low">
        <table className="w-full text-left border-collapse text-body-sm">
          <thead>
            <tr className="border-b border-dark-outline-variant bg-dark-surface-container text-secondary-text">
              <th className="px-gutter-md py-gutter-sm">Serial</th>
              <th className="px-gutter-md py-gutter-sm">Player</th>
              <th className="px-gutter-md py-gutter-sm">Format</th>
              <th className="px-gutter-md py-gutter-sm">Rarity</th>
              <th className="px-gutter-md py-gutter-sm text-right">OVR</th>
              <th className="px-gutter-md py-gutter-sm text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-outline-variant">
            {cards?.map((c) => (
              <tr key={c.id}>
                <td className="px-gutter-md py-gutter-sm font-mono text-royal-gold">{c.serialCode}</td>
                <td className="px-gutter-md py-gutter-sm font-medium">{c.playerName}</td>
                <td className="px-gutter-md py-gutter-sm">{c.format}</td>
                <td className="px-gutter-md py-gutter-sm">{c.rarity}</td>
                <td className="px-gutter-md py-gutter-sm text-right font-mono">{c.overallRating}</td>
                <td className="px-gutter-md py-gutter-sm text-right">
                  <button
                    type="button"
                    onClick={() => togglePublish(c)}
                    className="px-gutter-sm py-1 rounded bg-dark-surface-container-high border border-dark-outline-variant text-label-sm"
                  >
                    {c.published ? 'Unpublish' : 'Publish'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}

