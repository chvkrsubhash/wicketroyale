import type { SyntheticEvent } from 'react';
import type { CricketCardDTO } from '@wicket-royale/shared-types';

/** Artwork used when a player has no photo, or the photo cannot load. */
export function roleArt(role: string | undefined): string {
  if (role === 'BOWLER') return '/images/roles/bowler.jpg';
  if (role === 'WICKETKEEPER') return '/images/roles/keeper.jpg';
  return '/images/roles/batter.jpg';
}

export function cardArt(card: Pick<CricketCardDTO, 'artworkUrl' | 'role'>): string {
  return card.artworkUrl && !card.artworkUrl.endsWith('default-player.svg') ? card.artworkUrl : roleArt(card.role);
}

export function showRoleArt(role: string | undefined) {
  return (event: SyntheticEvent<HTMLImageElement>) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = roleArt(role);
  };
}
