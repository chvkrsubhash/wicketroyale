import Link from 'next/link';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-light-surface text-primary-text">
      <header className="border-b border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-4xl mx-auto px-gutter-xl h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-gutter-sm">
            <AnimatedLogo size="sm" />
            <span className="font-headline text-headline-sm">WICKET ROYALE</span>
          </Link>
          <Link href="/" className="text-label-md text-royal-gold hover:underline">
            Back to Home
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-gutter-xl py-section space-y-gutter-lg">
        <h1 className="font-headline text-display-md">Terms of Service</h1>
        <section className="p-gutter-xl rounded-md border border-light-outline-variant bg-light-surface space-y-gutter-md text-body-md">
          <h2 className="font-headline text-headline-sm">1. Acceptance of Terms</h2>
          <p>
            By accessing or playing Wicket Royale, you agree to abide by these Terms of Service and fair-play rules.
          </p>
          <h2 className="font-headline text-headline-sm">2. Fair Play &amp; Anti-Cheat</h2>
          <p>
            All matches are adjudicated by our authoritative server. Attempting to manipulate timers, inspect hidden opponent cards, automate gameplay, or collude in Ranked Battles may result in account suspension.
          </p>
          <h2 className="font-headline text-headline-sm">3. Virtual Items &amp; Accounts</h2>
          <p>
            Royale Coins, card collections, and custom decks are virtual in-game items with no cash value. You may delete your account at any time from Account Settings.
          </p>
          <h2 className="font-headline text-headline-sm">4. User Conduct</h2>
          <p>
            Players must choose respectful usernames and refrain from harassment or abuse. Player reports are reviewed by administrators.
          </p>
        </section>
      </main>
    </div>
  );
}

