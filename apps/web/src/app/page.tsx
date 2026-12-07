'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import type { CricketCardDTO } from '@wicket-royale/shared-types';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { CricketCard } from '@/components/cards/CricketCard';
import { apiFetch } from '@/lib/api';
import { useAppStore, type AuthUser } from '@/store/useAppStore';

interface LeaderboardRow {
  rank: number;
  username: string;
  countryCode: string;
  rating: number;
  tier: string;
  winRate: number;
}

export default function LandingPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const pushToast = useAppStore((s) => s.pushToast);

  const { data: leaderboard } = useQuery({
    queryKey: ['landing-leaderboard'],
    queryFn: () => apiFetch<LeaderboardRow[]>('/leaderboard?limit=5'),
  });

  const { data: showcaseCards, isLoading: loadingCards } = useQuery({
    queryKey: ['landing-showcase-cards'],
    queryFn: () => apiFetch<CricketCardDTO[]>('/cards?limit=3'),
  });

  async function handlePlayAsGuest() {
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/guest', {
        method: 'POST',
      });
      setUser(res.user);
      router.push('/play');
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Public Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
        <div className="max-w-7xl mx-auto px-gutter-xl h-16 flex items-center justify-between gap-gutter-lg">
          <a href="#top" className="flex items-center gap-gutter-sm shrink-0">
            <AnimatedLogo size="sm" />
            <span className="font-headline text-headline-sm tracking-tight whitespace-nowrap">
              WICKET ROYALE
            </span>
          </a>

          <nav aria-label="Public navigation" className="hidden md:flex items-center gap-gutter-xl">
            <a
              href="#how-to-play"
              className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change"
            >
              How to Play
            </a>
            <a
              href="#modes"
              className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change"
            >
              Game Modes
            </a>
            <a
              href="#leaderboard-preview"
              className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change"
            >
              Leaderboard
            </a>
            <a
              href="#faq"
              className="text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md sm:px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-label font-semibold whitespace-nowrap shrink-0 hover:opacity-90"
              >
                <span className="text-label-lg">Dashboard</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex items-center px-gutter-md py-gutter-sm rounded text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md sm:px-gutter-lg py-gutter-sm rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-label font-semibold whitespace-nowrap shrink-0 hover:opacity-90"
                >
                  <span className="text-label-lg">Play Now</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="relative border-b border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
          <div className="relative z-10 max-w-7xl mx-auto px-gutter-xl py-section lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-gutter-xl">
              <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-gutter-xs rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-royal-gold/50">
                <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
                <span className="text-label-md">
                  Season 4 • Competitive Cricket Trump Cards
                </span>
              </div>

              <div className="flex flex-col gap-gutter-md">
                <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-balance">
                  Your Cards. Your Strategy. Your Victory.
                </h1>
                <p className="text-body-lg text-pretty max-w-prose text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Command iconic Test, ODI, and T20 cricket cards in real-time tactical trump battles. Call the decisive stat, outsmart rivals, and claim every card in the prize pile.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-md">
                <Link
                  href={user ? '/play' : '/register'}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-label font-semibold hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    swords
                  </span>
                  <span className="text-label-lg">Play Now</span>
                </Link>
                <button
                  type="button"
                  onClick={handlePlayAsGuest}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label font-semibold hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest"
                >
                  <span className="text-label-lg">Play as Guest</span>
                </button>
                <a
                  href="#how-to-play"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded text-light-on-surface-variant dark:text-dark-on-surface-variant font-label font-semibold hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  <span className="text-label-lg">How to Play</span>
                </a>
              </div>

              <dl className="grid grid-cols-3 gap-gutter-lg pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    DECK SIZES
                  </dt>
                  <dd className="font-mono text-mono-lg tabular-nums">5 – 20</dd>
                </div>
                <div>
                  <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    COLLECTIBLE CARDS
                  </dt>
                  <dd className="font-mono text-mono-lg tabular-nums">105+</dd>
                </div>
                <div>
                  <dt className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    FORMATS
                  </dt>
                  <dd className="font-mono text-mono-lg tabular-nums text-royal-gold">
                    Test • ODI • T20
                  </dd>
                </div>
              </dl>
            </div>

            {/* Live Verified Real-World Cricket Cards Showcase */}
            <div className="lg:col-span-6 flex items-center justify-center py-gutter-xl">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md w-full">
                {showcaseCards && showcaseCards.length > 0 ? (
                  showcaseCards.map((c) => <CricketCard key={c.id} card={c} />)
                ) : (
                  <div className="sm:col-span-3 p-gutter-xl rounded-md border border-light-outline-variant text-center text-secondary-text">
                    {loadingCards
                      ? <WicketRoyaleLoader fullScreen={false} message="Loading player cards…" />
                      : 'No player cards available.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Game Mode Previews */}
        <section id="modes" className="max-w-7xl mx-auto px-gutter-xl py-section border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
            <div>
              <h2 className="font-headline text-headline-lg">Competitive &amp; Tactical Modes</h2>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Choose rapid matchmaking, ranked ladder climbs, or custom-rule private rooms.
              </p>
            </div>
            <Link href="/play" className="text-label-lg text-light-primary dark:text-royal-gold hover:underline">
              Explore all modes →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {[
              { icon: 'smart_toy', badge: 'Offline & Practice', title: 'Practice Arena', desc: 'Test card matchups against Easy, Medium, Hard, or Expert AI tacticians.', footer: 'Instant Start • No Rating Risk' },
              { icon: 'bolt', badge: 'Live Queue', title: 'Quick Play', desc: 'Casual 1v1 trump card battles with equal random decks and fast 20s timers.', footer: 'Balanced Random Decks', highlightBadge: true },
              { icon: 'military_tech', badge: 'Season 4', title: 'Ranked Battle', desc: 'Climb from Rookie to Royal tier in competitive rating-based duels.', footer: '7 Rank Tiers • Elo Ladder', goldBorder: true },
              { icon: 'tune', badge: 'Custom Rules', title: 'Private & Custom', desc: 'Configure deck size (5–20), format locks, country rules, and invite friends by code.', footer: 'Shareable Room Code' },
            ].map((m) => (
              <article
                key={m.title}
                className={`h-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border ${
                  m.goldBorder ? 'border-royal-gold/60' : 'border-light-outline-variant dark:border-dark-outline-variant'
                } p-gutter-lg flex flex-col justify-between gap-gutter-md`}
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <span className="material-symbols-outlined text-royal-gold" aria-hidden="true">{m.icon}</span>
                    <span
                      className={`text-label-sm px-gutter-sm py-gutter-xs rounded-sm ${
                        m.highlightBadge
                          ? 'bg-stadium-green text-primary-text'
                          : m.goldBorder
                          ? 'bg-royal-gold/20 border border-royal-gold text-royal-gold'
                          : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {m.badge}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-sm">{m.title}</h3>
                  <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{m.desc}</p>
                </div>
                <span className="text-label-md text-light-primary dark:text-royal-gold">{m.footer}</span>
              </article>
            ))}
          </div>
        </section>

        {/* How to Play & Live Leaderboard Preview */}
        <section id="how-to-play" className="max-w-7xl mx-auto px-gutter-xl py-section border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
              <h2 className="font-headline text-headline-lg">How a Round Plays Out</h2>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Built on classic childhood trump card rules with format-accurate cricket statistics.
              </p>
              <ol className="space-y-gutter-md">
                <li className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex gap-gutter-md">
                  <span className="font-mono text-mono-md text-royal-gold tabular-nums">01</span>
                  <div>
                    <h3 className="font-headline text-headline-sm">Inspect Your Active Card</h3>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Opponent cards stay hidden until you lock in your chosen statistic.</p>
                  </div>
                </li>
                <li className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex gap-gutter-md">
                  <span className="font-mono text-mono-md text-royal-gold tabular-nums">02</span>
                  <div>
                    <h3 className="font-headline text-headline-sm">Call Higher ▲ or Lower ▼ Stats</h3>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Runs and wickets win higher; bowling economy, average, and strike rate win lower.</p>
                  </div>
                </li>
                <li className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex gap-gutter-md">
                  <span className="font-mono text-mono-md text-royal-gold tabular-nums">03</span>
                  <div>
                    <h3 className="font-headline text-headline-sm">Collect Cards &amp; Prize Piles</h3>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Tied rounds stack into a shared prize pile awarded to the next round winner.</p>
                  </div>
                </li>
              </ol>
            </div>

            <div id="leaderboard-preview" className="lg:col-span-7 flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-lg">Global Royal Ladder</h2>
                <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Season 4 Top 5</span>
              </div>
              <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <th className="px-gutter-lg py-gutter-md">Rank</th>
                      <th className="px-gutter-lg py-gutter-md">Player</th>
                      <th className="px-gutter-lg py-gutter-md">Tier</th>
                      <th className="px-gutter-lg py-gutter-md text-right">Rating</th>
                      <th className="px-gutter-lg py-gutter-md text-right">Win %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {leaderboard && leaderboard.length > 0 ? (
                      leaderboard.map((row) => (
                        <tr key={row.username}>
                          <td className="px-gutter-lg py-gutter-md font-mono tabular-nums text-royal-gold">
                            #{String(row.rank).padStart(2, '0')}
                          </td>
                          <td className="px-gutter-lg py-gutter-md font-medium">
                            {row.username}{' '}
                            <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              • {row.countryCode}
                            </span>
                          </td>
                          <td className="px-gutter-lg py-gutter-md">
                            <span className="px-gutter-sm py-gutter-xs rounded-sm bg-royal-gold/20 border border-royal-gold text-label-sm text-royal-gold">
                              {row.tier}
                            </span>
                          </td>
                          <td className="px-gutter-lg py-gutter-md text-right font-mono tabular-nums">
                            {row.rating.toLocaleString()}
                          </td>
                          <td className="px-gutter-lg py-gutter-md text-right font-mono tabular-nums text-success">
                            {row.winRate}%
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-gutter-lg py-gutter-xl text-center text-body-sm text-secondary-text">
                          Play Ranked Battles to claim the #1 spot on the Season 4 Royal Ladder.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-7xl mx-auto px-gutter-xl py-section">
          <h2 className="font-headline text-headline-lg mb-gutter-xl">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <h3 className="font-headline text-headline-sm mb-gutter-xs">Are card statistics separated by cricket format?</h3>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Yes. Test, ODI, and T20 cards track format-specific career numbers so stats are never mixed across formats.</p>
            </div>
            <div className="p-gutter-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <h3 className="font-headline text-headline-sm mb-gutter-xs">How do virtual coins and card packs work?</h3>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Virtual coins are earned strictly through matches, daily challenges, and tournaments. There are no real-money purchases or wagering.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="max-w-7xl mx-auto px-gutter-xl py-gutter-xl flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <AnimatedLogo size="sm" />
            <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              © 2026 Wicket Royale. Real international cricket player statistics sourced under CC-BY-SA 4.0.
            </span>
          </div>
          <div className="flex items-center gap-gutter-lg text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <Link href="/disclaimer" className="hover:text-light-on-surface">Disclaimer</Link>
            <Link href="/terms" className="hover:text-light-on-surface">Terms</Link>
            <Link href="/privacy" className="hover:text-light-on-surface">Privacy</Link>
            <Link href="/play" className="hover:text-light-on-surface">Play</Link>
            <Link href="/leaderboard" className="hover:text-light-on-surface">Leaderboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

