'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';

export default function AdminReportsPage() {
  const { data: reports } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () =>
      apiFetch<
        {
          _id: string;
          reason: string;
          details: string;
          status: string;
          reporterId?: { username: string };
          reportedUserId?: { username: string };
        }[]
      >('/admin/reports'),
  });

  return (
    <AdminShell title="Player Reports">
      <div className="overflow-x-auto rounded-md border border-dark-outline-variant bg-dark-surface-container-low">
        <table className="w-full text-left border-collapse text-body-sm">
          <thead>
            <tr className="border-b border-dark-outline-variant bg-dark-surface-container text-secondary-text">
              <th className="px-gutter-md py-gutter-sm">Reporter</th>
              <th className="px-gutter-md py-gutter-sm">Reported Player</th>
              <th className="px-gutter-md py-gutter-sm">Reason</th>
              <th className="px-gutter-md py-gutter-sm">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-outline-variant">
            {reports?.map((r) => (
              <tr key={r._id}>
                <td className="px-gutter-md py-gutter-md">{r.reporterId?.username ?? '—'}</td>
                <td className="px-gutter-md py-gutter-md font-medium">{r.reportedUserId?.username ?? '—'}</td>
                <td className="px-gutter-md py-gutter-md">{r.reason}</td>
                <td className="px-gutter-md py-gutter-md font-mono">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}

