import type {
  CardRarity,
  CompetitionCategory,
  CricketCardDTO,
  CricketFormat,
  PlayerRole,
} from '@wicket-royale/shared-types';
import { CardModel, type ICard, type ICricketPlayer } from '../models/Cricket.js';
import { DeckModel, UserCollectionModel } from '../models/Economy.js';
import { AppError } from '../utils/response.js';

/** Empty when the dates are not confirmed, so the card never shows a guess. */
function eraLabel({ careerStartYear: start, careerEndYear: end, active }: ICricketPlayer): string {
  if (!start) return '';
  if (end) return start === end ? `${start}` : `${start}–${end}`;
  return active ? `${start}–Present` : `Debut ${start}`;
}

export function mapCardDocToDTO(
  card: ICard & { playerId: ICricketPlayer }
): CricketCardDTO {
  const player = card.playerId;
  const era = eraLabel(player);

  return {
    id: card._id.toString(),
    serialCode: card.serialCode,
    playerId: player._id.toString(),
    playerName: player.fullName,
    displayName: player.displayName,
    country: player.country,
    countryCode: player.countryCode,
    competitionCategory: player.competitionCategory ?? 'MENS',
    role: player.role,
    era,
    active: player.active,
    cardName: card.cardName,
    edition: card.edition,
    format: card.format,
    rarity: card.rarity,
    overallRating: card.overallRating,
    artworkUrl: card.artworkUrl || player.imageUrl || '/images/default-player.svg',
    imageLicense: player.imageLicense,
    imageAttribution: player.imageAttribution,
    statsSource: player.statsSource,
    statsSnapshotDate: player.statsSnapshotDate
      ? new Date(player.statsSnapshotDate).toISOString().slice(0, 10)
      : undefined,
    stats: card.stats,
    published: card.published,
    version: card.version,
  };
}

export async function getEligibleCardPool(filters: {
  format?: CricketFormat;
  countryCode?: string | null;
  rarity?: CardRarity | null;
  competitionCategory?: CompetitionCategory;
  role?: PlayerRole;
  legendsOnly?: boolean;
  modernEraOnly?: boolean;
}): Promise<CricketCardDTO[]> {
  const query: Record<string, unknown> = {
    published: true,
    archived: false,
  };
  if (filters.format) query.format = filters.format;
  if (filters.rarity) query.rarity = filters.rarity;

  const docs = await CardModel.find(query)
    .populate<{ playerId: ICricketPlayer }>('playerId')
    .lean();

  let filtered = docs.filter(
    (d) =>
      d.playerId &&
      !d.playerId.archived &&
      d.playerId.verificationStatus !== 'FICTIONAL' &&
      d.playerId.countryCode !== 'PAK' &&
      d.playerId.countryCode !== 'BAN'
  );

  if (filters.competitionCategory) {
    filtered = filtered.filter(
      (d) => (d.playerId.competitionCategory ?? 'MENS') === filters.competitionCategory
    );
  }
  if (filters.countryCode) {
    filtered = filtered.filter(
      (d) => d.playerId.countryCode === filters.countryCode?.toUpperCase()
    );
  }
  if (filters.role) {
    filtered = filtered.filter((d) => d.playerId.role === filters.role);
  }
  if (filters.legendsOnly) {
    filtered = filtered.filter(
      (d) => !d.playerId.active || d.edition === 'LEGENDS'
    );
  }
  if (filters.modernEraOnly) {
    filtered = filtered.filter((d) => (d.playerId.careerStartYear ?? 0) >= 2012);
  }

  return filtered.map((d) =>
    mapCardDocToDTO(d as unknown as ICard & { playerId: ICricketPlayer })
  );
}

/**
 * Loads a registered player's own cards for a match, prioritizing their saved
 * Deck for the requested format and topping up from their UserCollection.
 */
export async function getPlayerOwnedCardsForMatch(
  userId: string,
  deckSize: number,
  format?: CricketFormat
): Promise<CricketCardDTO[]> {
  const [decks, collection] = await Promise.all([
    DeckModel.find({ userId }).lean(),
    UserCollectionModel.find({ userId }).lean(),
  ]);

  const ownedCardIds = new Set(collection.map((item) => item.cardId.toString()));
  const preferredDeck =
    (format ? decks.find((d) => d.format === format) : undefined) ?? decks[0];

  const orderedIds: string[] = [];
  const seen = new Set<string>();

  if (preferredDeck) {
    for (const cid of preferredDeck.cardIds) {
      const idStr = cid.toString();
      if (ownedCardIds.has(idStr) && !seen.has(idStr)) {
        seen.add(idStr);
        orderedIds.push(idStr);
      }
    }
  }

  for (const idStr of ownedCardIds) {
    if (!seen.has(idStr)) {
      seen.add(idStr);
      orderedIds.push(idStr);
    }
  }

  const cardDocs = await CardModel.find({
    _id: { $in: orderedIds },
    ...(format ? { format } : {}),
    published: true,
    archived: false,
  })
    .populate<{ playerId: ICricketPlayer }>('playerId')
    .lean();

  const dtoById = new Map<string, CricketCardDTO>();
  for (const doc of cardDocs) {
    if (doc.playerId && !doc.playerId.archived) {
      dtoById.set(
        doc._id.toString(),
        mapCardDocToDTO(doc as unknown as ICard & { playerId: ICricketPlayer })
      );
    }
  }

  const ownedDtos = orderedIds
    .map((id) => dtoById.get(id))
    .filter((dto): dto is CricketCardDTO => Boolean(dto));

  if (ownedDtos.length < deckSize) {
    const formatLabel = format ? `${format} ` : '';
    throw new AppError(
      400,
      'INSUFFICIENT_OWNED_CARDS',
      `You own ${ownedDtos.length} ${formatLabel}card(s), but this match requires ${deckSize}. Open Card Packs or earn rewards to unlock more ${formatLabel}cards!`
    );
  }

  return ownedDtos.slice(0, deckSize);
}
