'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';

export default function AdminAuditPage() {
  const { data: logs } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () =>
      apiFetch<
        { _id: string; actorName: string; action: string; targetType: string; targetId: string; createdAt: string }[]
      >('/admin/audit-logs'),
  });

  return (
    <AdminShell title="Audit Logs">
      <div className="overflow-x-auto rounded-md border border-dark-outline-variant bg-dark-surface-container-low">
        <table className="w-full text-left border-collapse text-body-sm">
          <thead>
            <tr className="border-b border-dark-outline-variant bg-dark-surface-container text-secondary-text">
              <th className="px-gutter-md py-gutter-sm">Actor</th>
              <th className="px-gutter-md py-gutter-sm">Action</th>
              <th className="px-gutter-md py-gutter-sm">Target</th>
              <th className="px-gutter-md py-gutter-sm text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-outline-variant">
            {logs?.map((l) => (
              <tr key={l._id}>
                <td className="px-gutter-md py-gutter-md font-medium">{l.actorName}</td>
                <td className="px-gutter-md py-gutter-md font-mono text-royal-gold">{l.action}</td>
                <td className="px-gutter-md py-gutter-md">{l.targetType}</td>
                <td className="px-gutter-md py-gutter-md text-right font-mono text-secondary-text">
                  {new Date(l.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}

