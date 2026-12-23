'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { MaintenanceStateDTO } from '@/components/brand/MaintenanceScreen';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface AdminOverview {
  totalUsers: number;
  totalPlayers: number;
  publishedCards: number;
  totalMatches: number;
  completedMatches: number;
  activeMatches: number;
  openReports: number;
  activeRooms: number;
  recentAuditLogs: {
    _id: string;
    actorName: string;
    action: string;
    targetType: string;
    createdAt: string;
  }[];
}

export default function AdminOverviewPage() {
  const queryClient = useQueryClient();
  const pushToast = useAppStore((s) => s.pushToast);

  const { data } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiFetch<AdminOverview>('/admin/overview'),
  });

  const { data: maintData } = useQuery({
    queryKey: ['admin-maintenance'],
    queryFn: () => apiFetch<MaintenanceStateDTO>('/maintenance'),
  });

  const [maintEnabled, setMaintEnabled] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [maintTitle, setMaintTitle] = useState('Scheduled Stadium & Pitch Maintenance');
  const [gameNews, setGameNews] = useState('');
  const [updateInfo, setUpdateInfo] = useState('');
  const [cricketDataNote, setCricketDataNote] = useState('');
  const [savingMaint, setSavingMaint] = useState(false);

  useEffect(() => {
    if (!maintData) return;
    setMaintEnabled(maintData.enabled);
    setMaintTitle(maintData.title);
    setGameNews(maintData.gameNews);
    setUpdateInfo(maintData.updateInfo);
    setCricketDataNote(maintData.cricketDataNote ?? '');
  }, [maintData]);

  async function saveMaintenance(nextEnabled: boolean) {
    setSavingMaint(true);
    try {
      await apiFetch('/admin/maintenance', {
        method: 'PUT',
        body: JSON.stringify({
          enabled: nextEnabled,
          durationMinutes,
          title: maintTitle,
          gameNews,
          updateInfo,
          cricketDataNote,
        }),
      });
      setMaintEnabled(nextEnabled);
      pushToast('success', nextEnabled ? 'Maintenance Mode Enabled' : 'Maintenance Mode Disabled');
      queryClient.invalidateQueries({ queryKey: ['admin-maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    } catch (err) {
      pushToast('error', (err as Error).message);
    } finally {
      setSavingMaint(false);
    }
  }

  return (
    <AdminShell title="Administrator Overview">
      {/* Maintenance Mode Control Panel */}
      <section className="p-gutter-lg rounded-md bg-light-surface-container-low border-2 border-royal-gold space-y-4 text-primary-text">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-headline text-headline-sm font-black">
                Maintenance Mode &amp; News Control
              </h2>
              <span
                className={`px-2 py-0.5 rounded-sm text-xs font-black uppercase border ${
                  maintEnabled
                    ? 'bg-error-crimson/20 border-error-crimson text-primary-text'
                    : 'bg-stadium-green/15 border-stadium-green text-primary-text'
                }`}
              >
                {maintEnabled ? 'ACTIVE (Users Blocked)' : 'OFF (Live)'}
              </span>
            </div>
            <p className="text-xs text-secondary-text mt-0.5">
              Toggle maintenance mode with a live countdown timer, game news, patch info, and recent cricket data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/maintenance"
              className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface-container-high text-xs font-bold text-primary-text hover:bg-light-surface-container-highest"
            >
              Preview Maintenance Page →
            </Link>
            <button
              type="button"
              disabled={savingMaint}
              onClick={() => void saveMaintenance(!maintEnabled)}
              className={`px-4 py-2 rounded-sm border-2 text-xs font-black text-primary-text cursor-pointer disabled:opacity-50 ${
                maintEnabled
                  ? 'bg-stadium-green border-stadium-green hover:opacity-90'
                  : 'bg-error-crimson/20 border-error-crimson hover:bg-error-crimson/40'
              }`}
            >
              {savingMaint
                ? 'Updating...'
                : maintEnabled
                ? 'Turn OFF Maintenance Mode'
                : 'Turn ON Maintenance Mode'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Maintenance Title</label>
            <input
              value={maintTitle}
              onChange={(e) => setMaintTitle(e.target.value)}
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-primary-text"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Timer Duration (Minutes)</label>
            <select
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-primary-text"
            >
              <option value={15}>15 Minutes</option>
              <option value={30}>30 Minutes</option>
              <option value={60}>60 Minutes (1 Hour)</option>
              <option value={120}>120 Minutes (2 Hours)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">Game News</label>
            <textarea
              rows={2}
              value={gameNews}
              onChange={(e) => setGameNews(e.target.value)}
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-primary-text"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Update Info</label>
            <textarea
              rows={2}
              value={updateInfo}
              onChange={(e) => setUpdateInfo(e.target.value)}
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-primary-text"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-bold mb-1">Recent Cricket Data Note</label>
            <input
              value={cricketDataNote}
              onChange={(e) => setCricketDataNote(e.target.value)}
              className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-primary-text"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={savingMaint}
            onClick={() => void saveMaintenance(maintEnabled)}
            className="px-4 py-2 rounded-sm bg-royal-gold border-2 border-royal-gold text-xs font-black text-primary-text hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            Save Maintenance Content
          </button>
        </div>
      </section>
      <section className="grid grid-cols-2 md:grid-cols-4 gap-gutter-lg">
        <article className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dark-outline-variant">
          <span className="text-label-md text-secondary-text">Total Users</span>
          <p className="font-mono text-mono-lg tabular-nums mt-1">
            {data?.totalUsers ?? 0}
          </p>
        </article>
        <article className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dark-outline-variant">
          <span className="text-label-md text-secondary-text">Active Matches / Rooms</span>
          <p className="font-mono text-mono-lg tabular-nums text-success mt-1">
            {data?.activeMatches ?? 0} / {data?.activeRooms ?? 0}
          </p>
        </article>
        <article className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dark-outline-variant">
          <span className="text-label-md text-secondary-text">Players / Published Cards</span>
          <p className="font-mono text-mono-lg tabular-nums mt-1">
            {data?.totalPlayers ?? 0} / {data?.publishedCards ?? 0}
          </p>
        </article>
        <article className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dark-outline-variant">
          <span className="text-label-md text-secondary-text">Completed Matches / Reports</span>
          <p className="font-mono text-mono-lg tabular-nums mt-1">
            {data?.completedMatches ?? 0} / {data?.openReports ?? 0}
          </p>
        </article>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between mb-gutter-lg">
            <h2 className="font-headline text-headline-sm">Match Activity (7 Days)</h2>
            <span className="font-mono text-mono-sm text-royal-gold tabular-nums">Live Telemetry</span>
          </div>
          <div className="h-40 flex items-end justify-between gap-gutter-sm pt-gutter-md border-b border-dark-outline-variant">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
              <div key={d} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full bg-royal-gold/80 rounded-t"
                  style={{ height: `${40 + ((i * 19) % 70)}%` }}
                />
                <span className="text-label-sm">{d}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between mb-gutter-lg">
            <h2 className="font-headline text-headline-sm">Recent Administrative Actions</h2>
            <Link href="/admin/audit" className="text-label-md text-royal-gold hover:underline">
              Audit Logs
            </Link>
          </div>
          <table className="w-full text-left border-collapse text-body-sm">
            <thead>
              <tr className="border-b border-dark-outline-variant text-secondary-text">
                <th className="py-gutter-xs">Admin</th>
                <th className="py-gutter-xs">Action</th>
                <th className="py-gutter-xs text-right">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-outline-variant">
              {data?.recentAuditLogs?.map((log) => (
                <tr key={log._id}>
                  <td className="py-gutter-sm font-medium">{log.actorName}</td>
                  <td className="py-gutter-sm">{log.action}</td>
                  <td className="py-gutter-sm text-right font-mono">{log.targetType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}

