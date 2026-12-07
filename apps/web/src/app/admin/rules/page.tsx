'use client';

import { useState } from 'react';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function AdminRulesPage() {
  const pushToast = useAppStore((s) => s.pushToast);
  const [turnTimerSeconds, setTurnTimerSeconds] = useState(20);
  const [kFactor, setKFactor] = useState(32);

  async function saveRules(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/admin/config', {
        method: 'PUT',
        body: JSON.stringify({
          key: 'GAME_RULES',
          value: { turnTimerSeconds, kFactor },
        }),
      });
      pushToast('success', 'Game rules saved and logged.');
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  return (
    <AdminShell title="Game Rules Configuration">
      <form
        onSubmit={saveRules}
        className="max-w-lg p-gutter-xl rounded-md bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-md"
      >
        <div>
          <label className="block text-label-md mb-1">Default Turn Timer (Seconds)</label>
          <input
            type="number"
            min={10}
            max={60}
            value={turnTimerSeconds}
            onChange={(e) => setTurnTimerSeconds(Number(e.target.value))}
            className="w-full px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
          />
        </div>
        <div>
          <label className="block text-label-md mb-1">Ranked Elo K-Factor</label>
          <input
            type="number"
            min={10}
            max={64}
            value={kFactor}
            onChange={(e) => setKFactor(Number(e.target.value))}
            className="w-full px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
          />
        </div>
        <button
          type="submit"
          className="px-gutter-xl py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold"
        >
          Save Configuration
        </button>
      </form>
    </AdminShell>
  );
}

