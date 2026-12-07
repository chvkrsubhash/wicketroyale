'use client';

import { useState } from 'react';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function SettingsPage() {
  const user = useAppStore((s) => s.user);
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

  return (
    <AppShell breadcrumb="Settings">
      <div className="flex items-center gap-gutter-md">
        <AnimatedLogo size="md" />
        <div>
          <h1 className="font-headline text-headline-lg">Account Settings</h1>
          <p className="text-body-md text-secondary-text">
            Manage your profile, security credentials, and display preferences.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
        <section className="p-gutter-xl rounded-md bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-sm">
          <h2 className="font-headline text-headline-sm">Profile Summary</h2>
          <p className="text-body-md">Username: <strong>{user?.username ?? 'Guest'}</strong></p>
          <p className="text-body-md">Role: <strong>{user?.role ?? 'GUEST'}</strong></p>
          <p className="text-body-md">Level: <strong>{user?.level ?? 1}</strong> ({user?.xp ?? 0} XP)</p>
        </section>

        <form
          onSubmit={handleChangePassword}
          className="p-gutter-xl rounded-md bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-md"
        >
          <h2 className="font-headline text-headline-sm">Change Password</h2>
          <div>
            <label className="block text-label-md mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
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
              className="w-full px-gutter-md py-gutter-sm rounded bg-dark-surface border border-dark-outline-variant"
            />
          </div>
          <button
            type="submit"
            disabled={user?.isGuest}
            className="px-gutter-lg py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold disabled:opacity-40"
          >
            Update Password
          </button>
        </form>
      </div>
    </AppShell>
  );
}

