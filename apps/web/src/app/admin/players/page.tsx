'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function AdminPlayersPage() {
  const queryClient = useQueryClient();
  const pushToast = useAppStore((s) => s.pushToast);

  const [playerCode, setPlayerCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [country, setCountry] = useState('India');
  const [countryCode, setCountryCode] = useState('IND');
  const [role, setRole] = useState('BATSMAN');
  const [careerStartYear, setCareerStartYear] = useState(2019);

  const { data: players } = useQuery({
    queryKey: ['admin-players'],
    queryFn: () =>
      apiFetch<
        { _id: string; playerCode: string; fullName: string; countryCode: string; role: string }[]
      >('/players?limit=50'),
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/admin/players', {
        method: 'POST',
        body: JSON.stringify({
          playerCode,
          fullName,
          displayName: fullName,
          country,
          countryCode,
          role,
          careerStartYear: Number(careerStartYear),
        }),
      });
      pushToast('success', `Player ${fullName} created`);
      setPlayerCode('');
      setFullName('');
      queryClient.invalidateQueries({ queryKey: ['admin-players'] });
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  return (
    <AdminShell title="Cricket Players">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 p-gutter-lg rounded-md bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-md"
        >
          <h2 className="font-headline text-headline-sm">Add Cricket Player</h2>
          <input
            type="text"
            required
            placeholder="Player Code (e.g. WRP-901)"
            value={playerCode}
            onChange={(e) => setPlayerCode(e.target.value)}
            className="w-full px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
          />
          <input
            type="text"
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
          />
          <div className="grid grid-cols-2 gap-gutter-sm">
            <input
              type="text"
              required
              placeholder="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
            />
            <input
              type="text"
              required
              placeholder="Code (IND)"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
            />
          </div>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
            >
              <option value="BATSMAN">Batsman</option>
              <option value="BOWLER">Bowler</option>
              <option value="ALL_ROUNDER">All-rounder</option>
              <option value="WICKETKEEPER">Wicketkeeper</option>
            </select>
            <input
              type="number"
              value={careerStartYear}
              onChange={(e) => setCareerStartYear(Number(e.target.value))}
              className="px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
            />
          </div>
          <button
            type="submit"
            className="w-full py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold"
          >
            Create Player
          </button>
        </form>

        <div className="lg:col-span-8 overflow-x-auto rounded-md border border-dark-outline-variant bg-dark-surface-container-low">
          <table className="w-full text-left border-collapse text-body-sm">
            <thead>
              <tr className="border-b border-dark-outline-variant bg-dark-surface-container text-secondary-text">
                <th className="px-gutter-md py-gutter-sm">Code</th>
                <th className="px-gutter-md py-gutter-sm">Name</th>
                <th className="px-gutter-md py-gutter-sm">Country</th>
                <th className="px-gutter-md py-gutter-sm">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-outline-variant">
              {players?.map((p) => (
                <tr key={p._id}>
                  <td className="px-gutter-md py-gutter-sm font-mono text-royal-gold">{p.playerCode}</td>
                  <td className="px-gutter-md py-gutter-sm font-medium">{p.fullName}</td>
                  <td className="px-gutter-md py-gutter-sm">{p.countryCode}</td>
                  <td className="px-gutter-md py-gutter-sm">{p.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

