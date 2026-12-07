'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function SettingsPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const pushToast = useAppStore((s) => s.pushToast);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      pushToast('success', 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    pushToast('info', 'Signed out successfully.');
    router.push('/login');
  }

  return (
    <AppShell breadcrumb="Settings">
      <div>
        <h1 className="font-headline text-headline-lg">Account Settings</h1>
        <p className="text-body-md text-secondary-text">
          Manage your profile, security credentials, and session.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
        <section className="p-gutter-xl rounded-md bg-light-surface border border-light-outline-variant flex flex-col justify-between gap-gutter-lg">
          <div className="space-y-gutter-sm">
            <h2 className="font-headline text-headline-sm">Profile &amp; Session</h2>
            <p className="text-body-md">
              Username: <strong>{user?.username ?? 'Guest'}</strong>
            </p>
            <p className="text-body-md">
              Role: <strong>{user?.role ?? 'GUEST'}</strong>
            </p>
            <p className="text-body-md">
              Level: <strong>{user?.level ?? 1}</strong> ({user?.xp ?? 0} XP)
            </p>
          </div>

          <div className="pt-gutter-md border-t border-light-outline-variant">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-error-crimson font-label font-semibold text-label-md hover:opacity-90"
            >
              <span className="material-symbols-outlined text-body-md">logout</span>
              <span>Sign Out / Logout</span>
            </button>
          </div>
        </section>

        <form
          onSubmit={handleChangePassword}
          className="p-gutter-xl rounded-md bg-light-surface border border-light-outline-variant space-y-gutter-md"
        >
          <h2 className="font-headline text-headline-sm">Change Password</h2>
          <div>
            <label className="block text-label-md mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant"
            />
          </div>
          <div>
            <label className="block text-label-md mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant"
            />
          </div>
          <button
            type="submit"
            disabled={user?.isGuest}
            className="px-gutter-lg py-gutter-sm rounded bg-royal-gold font-label font-semibold disabled:opacity-40"
          >
            Update Password
          </button>
        </form>
      </div>
    </AppShell>
  );
}
