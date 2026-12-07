'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CricketAuthBackdrop } from '@/components/auth/CricketAuthBackdrop';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { apiFetch } from '@/lib/api';
import { useAppStore, type AuthUser } from '@/store/useAppStore';

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAppStore((s) => s.setUser);
  const pushToast = useAppStore((s) => s.pushToast);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [enteringDashboard, setEnteringDashboard] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password }),
      });
      setUser(res.user);
      setEnteringDashboard(true);
      pushToast('success', 'Account created! 500 starter Royale Coins & 3 starter decks added.');
      router.push('/dashboard');
    } catch (err) {
      pushToast('error', (err as Error).message);
      setLoading(false);
    }
  }

  if (enteringDashboard) {
    return (
      <WicketRoyaleLoader
        message="Setting Up Your Squad..."
        subMessage="Creating 3 starter decks and entering your dashboard"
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
            <h1 className="font-headline text-headline-md">Create Your Squad</h1>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Start with 500 Royale Coins and 3 starter decks.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-gutter-md">
          <div>
            <label htmlFor="username" className="block text-label-md mb-1">
              Username
            </label>
            <input
              id="username"
              type="text"
              required
              minLength={3}
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Rohan_K"
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:border-royal-gold focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-label-md mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:border-royal-gold focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-label-md mb-1">
              Password (8+ chars, uppercase, lowercase, number)
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:border-royal-gold focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-gutter-sm rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-label font-semibold text-label-lg hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Already registered?{' '}
          <Link href="/login" className="text-royal-gold font-semibold hover:underline">
            Sign In
          </Link>
        </p>
        <p className="text-center text-body-sm text-secondary-text">
          <Link href="/disclaimer" className="hover:underline">Disclaimer</Link> •{' '}
          <Link href="/terms" className="hover:underline">Terms</Link> •{' '}
          <Link href="/privacy" className="hover:underline">Privacy</Link>
        </p>
      </div>
    </div>
  );
}

