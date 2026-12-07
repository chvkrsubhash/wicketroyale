import Link from 'next/link';
import { AnimatedLogo } from '@/components/brand/AnimatedLogo';

export default function DisclaimerPage() {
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
        <h1 className="font-headline text-display-md">Disclaimer</h1>
        <section className="p-gutter-xl rounded-md border border-light-outline-variant bg-light-surface space-y-gutter-md text-body-md">
          <p>
            <strong>Skill-Based Entertainment Only:</strong> Wicket Royale is a free-to-play, skill-based cricket trump card strategy game inspired by traditional trading card games. It is <strong>not</strong> a fantasy cricket betting platform, gambling product, or real-money gaming service.
          </p>
          <p>
            <strong>No Real-Money Prizes or Purchases:</strong> Virtual <em>Royale Coins</em> and virtual card packs have zero monetary value, cannot be bought with real currency, and cannot be redeemed or cashed out for money or prizes.
          </p>
          <p>
            <strong>Cricket Statistics &amp; Attribution:</strong> Real-world international player career statistics are sourced from Wikipedia cricketer infoboxes (licensed under <strong>CC-BY-SA 4.0</strong>) and Wikidata (<strong>CC0 1.0</strong>). Player photographs are sourced from Wikimedia Commons under their respective open licenses, with neutral silhouette placeholders used where licensed photos are unavailable.
          </p>
          <p>
            <strong>Game Ratings &amp; Rarity:</strong> Overall card ratings (55–99) and card rarity tiers (Common, Rare, Epic, Legendary, Mythic) are Wicket Royale game-generated values for matchmaking and gameplay balance, not official ICC rankings.
          </p>
          <p>
            <strong>No Official Affiliation:</strong> Wicket Royale is an independent application and is not affiliated with, endorsed by, or sponsored by the International Cricket Council (ICC) or any national cricket board.
          </p>
        </section>
      </main>
    </div>
  );
}

