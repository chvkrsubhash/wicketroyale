'use client';

import { useState } from 'react';
import type { RankTierInfo } from '@wicket-royale/shared-types';

interface RankEmblemProps {
  tier: RankTierInfo;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-7 h-7', icon: 'text-sm' },
  sm: { box: 'w-9 h-9', icon: 'text-base' },
  md: { box: 'w-12 h-12', icon: 'text-xl' },
  lg: { box: 'w-16 h-16', icon: 'text-2xl' },
  xl: { box: 'w-20 h-20', icon: 'text-3xl' },
};

/**
 * Renders the ranked league emblem from `/images/ranks/<slug>.png`
 * with a crisp styled fallback badge when the artwork asset is not yet added.
 */
export function RankEmblem({ tier, size = 'md', className = '' }: RankEmblemProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const dims = SIZE_MAP[size];

  if (!imgFailed && tier.badgeImage) {
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-xl overflow-hidden shrink-0 ${dims.box} ${className}`}
        style={{
          backgroundColor: `${tier.badgeColor}14`,
          border: `1.5px solid ${tier.badgeColor}45`,
        }}
        title={`${tier.name} (${tier.minRating}${tier.maxRating !== null && tier.maxRating < 99999 ? `–${tier.maxRating}` : '+'} Trophies)`}
      >
        <img
          src={tier.badgeImage}
          alt={tier.name}
          className="w-full h-full object-contain p-1"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-xl shrink-0 shadow-sm ${dims.box} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${tier.badgeColor}22 0%, ${tier.badgeColor}0D 100%)`,
        border: `1.5px solid ${tier.badgeColor}55`,
      }}
      title={`${tier.name} (${tier.minRating}${tier.maxRating !== null && tier.maxRating < 99999 ? `–${tier.maxRating}` : '+'} Trophies)`}
    >
      <span className={`${dims.icon} leading-none select-none`} aria-hidden="true">
        {tier.fallbackIcon || '🏆'}
      </span>
    </div>
  );
}

