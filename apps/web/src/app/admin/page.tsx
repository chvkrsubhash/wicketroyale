'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';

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
  const { data } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiFetch<AdminOverview>('/admin/overview'),
  });

  return (
    <AdminShell title="Administrator Overview">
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

