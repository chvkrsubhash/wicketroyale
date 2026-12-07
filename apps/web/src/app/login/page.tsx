'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CricketAuthBackdrop } from '@/components/auth/CricketAuthBackdrop';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { apiFetch } from '@/lib/api';
import { useAppStore, type AuthUser } from '@/store/useAppStore';

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAppStore((s) => s.setUser);
  const pushToast = useAppStore((s) => s.pushToast);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [enteringDashboard, setEnteringDashboard] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      setUser(res.user);
      setEnteringDashboard(true);
      pushToast('success', `Welcome back, ${res.user.username}!`);
      if (res.user.role === 'ADMIN' || res.user.role === 'SUPER_ADMIN') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      pushToast('error', (err as Error).message);
      setLoading(false);
    }
  }

  async function handleGuest() {
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/guest', { method: 'POST' });
      setUser(res.user);
      router.push('/play');
    } catch (err) {
      pushToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (enteringDashboard) {
    return (
      <WicketRoyaleLoader
        message="Signing You In..."
        subMessage="Verifying credentials and entering your dashboard"
      />
    );
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-light-surface p-gutter-lg">
      <CricketAuthBackdrop />
      <div className="relative z-10 w-full max-w-md rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl space-y-gutter-xl">
        <div className="flex items-center gap-gutter-md">
          <AnimatedLogo size="lg" />
          <div>
            <h1 className="font-headline text-headline-md">Sign In to Wicket Royale</h1>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Your Cards. Your Strategy. Your Victory.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-gutter-md">
          <div>
            <label htmlFor="identifier" className="block text-label-md mb-1">
              Email or Username
            </label>
            <input
              id="identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:border-royal-gold focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="password" className="text-label-md">
                Password
              </label>
              <Link href="/forgot-password" className="text-label-sm text-royal-gold hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:border-royal-gold focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-body-sm">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded border-dark-outline-variant"
            />
            Remember my session (14 days)
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-gutter-sm rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-label font-semibold text-label-lg hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant space-y-gutter-sm">
          <button
            type="button"
            onClick={handleGuest}
            disabled={loading}
            className="w-full py-gutter-sm rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label font-semibold text-label-lg"
          >
            Continue as Guest (Practice Mode)
          </button>
          <p className="text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            New to Wicket Royale?{' '}
            <Link href="/register" className="text-royal-gold font-semibold hover:underline">
              Create Account
            </Link>
          </p>
          <p className="text-center text-body-sm text-secondary-text">
            <Link href="/disclaimer" className="hover:underline">Disclaimer</Link> •{' '}
            <Link href="/terms" className="hover:underline">Terms</Link> •{' '}
            <Link href="/privacy" className="hover:underline">Privacy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

