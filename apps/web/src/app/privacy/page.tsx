import Link from 'next/link';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';

export default function PrivacyPage() {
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
        <h1 className="font-headline text-display-md">Privacy Policy</h1>
        <section className="p-gutter-xl rounded-md border border-light-outline-variant bg-light-surface space-y-gutter-md text-body-md">
          <h2 className="font-headline text-headline-sm">1. Information We Collect</h2>
          <p>
            When you register an account, we store your username, email address, securely hashed password (never plaintext), gameplay match history, ratings, and virtual collection records.
          </p>
          <h2 className="font-headline text-headline-sm">2. Cookies &amp; Sessions</h2>
          <p>
            We use secure HTTP-only authentication cookies solely to keep you signed in and protect against unauthorized access.
          </p>
          <h2 className="font-headline text-headline-sm">3. Data Sharing &amp; Deletion</h2>
          <p>
            We never sell your personal email or account data. Public profiles and leaderboards display only your username, country code, and match ratings. You may permanently delete your account at any time.
          </p>
        </section>
      </main>
    </div>
  );
}

