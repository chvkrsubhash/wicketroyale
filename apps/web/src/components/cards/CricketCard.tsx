'use client';

import type { CardRarity, CricketCardDTO } from '@wicket-royale/shared-types';

const RARITY_STYLES: Record<
  CardRarity,
  { border: string; badge: string; text: string }
> = {
  COMMON: {
    border: 'border-rarity-common',
    badge: 'bg-rarity-common/20 border-rarity-common text-rarity-common',
    text: 'text-rarity-common',
  },
  RARE: {
    border: 'border-rarity-rare',
    badge: 'bg-rarity-rare/20 border-rarity-rare text-rarity-rare',
    text: 'text-rarity-rare',
  },
  EPIC: {
    border: 'border-rarity-epic',
    badge: 'bg-rarity-epic/20 border-rarity-epic text-light-on-surface dark:text-dark-on-surface',
    text: 'text-rarity-epic',
  },
  LEGENDARY: {
    border: 'border-royal-gold',
    badge: 'bg-royal-gold/20 border-royal-gold text-royal-gold',
    text: 'text-royal-gold',
  },
  MYTHIC: {
    border: 'border-rarity-mythic',
    badge: 'bg-rarity-mythic/20 border-rarity-mythic text-light-error dark:text-dark-error',
    text: 'text-light-error dark:text-dark-error',
  },
};

export function CricketCard({
  card,
  locked = false,
  favourite = false,
  onToggleFavourite,
  onClick,
}: {
  card: CricketCardDTO;
  locked?: boolean;
  favourite?: boolean;
  onToggleFavourite?: () => void;
  onClick?: () => void;
}) {
  const style = RARITY_STYLES[card.rarity] ?? RARITY_STYLES.COMMON;
  const formatLabel = card.format === 'T20I' ? 'T20' : card.format;
  const roleLabel =
    card.role === 'ALL_ROUNDER'
      ? 'All-rounder'
      : card.role === 'WICKETKEEPER'
      ? 'Wicketkeeper'
      : card.role === 'BATSMAN'
      ? 'Batsman'
      : 'Bowler';

  const rarityElevation =
    !locked && card.rarity === 'LEGENDARY'
      ? 'wr-card-legendary'
      : !locked && card.rarity === 'MYTHIC'
      ? 'wr-card-mythic'
      : '';

  return (
    <article
      onClick={onClick}
      className={`wr-card-frame ${rarityElevation} rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-gutter-sm ${
        locked
          ? 'border border-dashed border-light-outline-variant dark:border-dark-outline-variant opacity-80'
          : `border-2 ${style.border}`
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center justify-between gap-gutter-xs">
        <span className={`font-mono text-mono-sm tabular-nums ${locked ? '' : style.text}`}>
          {card.serialCode} • {formatLabel}
        </span>
        {locked ? (
          <span className="inline-flex items-center gap-1 text-label-sm">
            <span className="material-symbols-outlined text-body-sm">lock</span> Locked
          </span>
        ) : (
          <div className="flex items-center gap-1">
            {onToggleFavourite && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavourite();
                }}
                aria-label={favourite ? 'Remove from favourites' : 'Add to favourites'}
                className="text-royal-gold hover:opacity-80"
              >
                <span className="material-symbols-outlined text-body-md">
                  {favourite ? 'star' : 'star_outline'}
                </span>
              </button>
            )}
            <span
              className={`px-gutter-sm py-0.5 rounded-sm border text-label-sm uppercase ${style.badge}`}
            >
              {card.rarity}
            </span>
          </div>
        )}
      </div>

      <img
        src={card.artworkUrl || '/images/default-player.svg'}
        alt={card.playerName}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = '/images/default-player.svg';
        }}
        className={`w-full h-40 object-cover object-top rounded border ${
          locked ? 'grayscale border-dark-outline-variant' : 'border-dark-outline-variant'
        }`}
      />

      <div className="flex items-baseline justify-between gap-gutter-xs">
        <h3 className="font-headline text-headline-sm truncate">{card.playerName}</h3>
        <span className="font-mono text-mono-lg text-royal-gold tabular-nums font-bold">
          {card.overallRating}
        </span>
      </div>

      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {card.countryCode} • {roleLabel}
      </p>

      <div className="space-y-1 text-body-sm font-mono tabular-nums pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
        {card.role === 'BOWLER' ? (
          <>
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Wickets ▲
              </span>
              <span>{card.stats.wickets ?? 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Bowl Avg ▼
              </span>
              <span>{card.stats.bowlingAverage ?? 'N/A'}</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Strike Rate ▲
              </span>
              <span>{card.stats.battingStrikeRate ?? 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Bat Avg ▲
              </span>
              <span>{card.stats.battingAverage ?? 'N/A'}</span>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

