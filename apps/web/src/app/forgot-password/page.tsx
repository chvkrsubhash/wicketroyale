'use client';

import Link from 'next/link';
import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function ForgotPasswordPage() {
  const pushToast = useAppStore((s) => s.pushToast);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSubmitted(true);
      pushToast('success', 'Reset instructions sent if account exists.');
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface p-gutter-lg">
      <div className="w-full max-w-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl space-y-gutter-lg">
        <h1 className="font-headline text-headline-md">Reset Password</h1>
        {submitted ? (
          <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            If an account exists for <strong>{email}</strong>, a single-use password reset token has been dispatched.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-gutter-md">
            <div>
              <label htmlFor="email" className="block text-label-md mb-1">
                Account Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              />
            </div>
            <button
              type="submit"
              className="w-full py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold"
            >
              Send Reset Link
            </button>
          </form>
        )}
        <Link href="/login" className="block text-center text-body-sm text-royal-gold hover:underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}

