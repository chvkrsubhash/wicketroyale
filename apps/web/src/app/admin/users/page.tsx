'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface AdminUser {
  _id: string;
  username: string;
  email: string;
  role: string;
  status: string;
  level: number;
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const pushToast = useAppStore((s) => s.pushToast);
  const [search, setSearch] = useState('');

  const { data: users } = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () => apiFetch<AdminUser[]>(`/admin/users?search=${encodeURIComponent(search)}`),
  });

  async function toggleStatus(u: AdminUser) {
    const nextStatus = u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    if (!confirm(`Confirm setting ${u.username} status to ${nextStatus}?`)) return;
    await apiFetch(`/admin/users/${u._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    pushToast('success', `User ${u.username} is now ${nextStatus}`);
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  }

  return (
    <AdminShell title="User Management">
      <div className="flex gap-gutter-md">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search username or email..."
          className="max-w-sm w-full px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
        />
      </div>

      <div className="overflow-x-auto rounded-md border border-dark-outline-variant bg-dark-surface-container-low">
        <table className="w-full text-left border-collapse text-body-sm">
          <thead>
            <tr className="border-b border-dark-outline-variant bg-dark-surface-container text-secondary-text">
              <th className="px-gutter-md py-gutter-sm">Username</th>
              <th className="px-gutter-md py-gutter-sm">Email</th>
              <th className="px-gutter-md py-gutter-sm">Role</th>
              <th className="px-gutter-md py-gutter-sm">Status</th>
              <th className="px-gutter-md py-gutter-sm text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-outline-variant">
            {users?.map((u) => (
              <tr key={u._id}>
                <td className="px-gutter-md py-gutter-md font-medium">{u.username}</td>
                <td className="px-gutter-md py-gutter-md text-secondary-text">{u.email}</td>
                <td className="px-gutter-md py-gutter-md font-mono">{u.role}</td>
                <td className="px-gutter-md py-gutter-md">{u.status}</td>
                <td className="px-gutter-md py-gutter-md text-right">
                  <button
                    type="button"
                    onClick={() => toggleStatus(u)}
                    className="px-gutter-sm py-1 rounded bg-dark-surface-container-high border border-dark-outline-variant text-label-sm"
                  >
                    {u.status === 'SUSPENDED' ? 'Restore' : 'Suspend'}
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

