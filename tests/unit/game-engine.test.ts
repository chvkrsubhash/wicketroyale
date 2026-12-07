import { describe, it, expect } from 'vitest';
import {
  calculateCardDiffRankDelta,
  calculateEloDelta,
  calculateRarityMatchRatingDelta,
  computeOverallRating,
  DEFAULT_MATCH_RULES,
  DEFAULT_PACK_PROBABILITIES,
  getLevelProgressFromXp,
  getMatchDurationSecondsForDeckSize,
  getRankTierForRating,
  getStatClashCommentary,
} from '@wicket-royale/game-config';
import {
  assertEngineInvariants,
  chooseAIAttribute,
  createMatch,
  forfeitByDisconnect,
  sanitizeMatchStateForPlayer,
  selectAttribute,
  surrenderMatch,
} from '@wicket-royale/game-engine';
import type { CricketCardDTO } from '@wicket-royale/shared-types';

function makeCard(
  id: string,
  overrides: Partial<CricketCardDTO['stats']> = {},
  role: CricketCardDTO['role'] = 'ALL_ROUNDER'
): CricketCardDTO {
  return {
    id,
    serialCode: `#WR-${id}`,
    playerId: `p-${id}`,
    playerName: `Player ${id}`,
    displayName: `P. ${id}`,
    country: 'India',
    countryCode: 'IND',
    competitionCategory: 'MENS',
    role,
    era: '2018-2026',
    active: true,
    cardName: `Player ${id}`,
    edition: 'T20',
    format: 'T20I',
    rarity: 'RARE',
    overallRating: 82,
    artworkUrl: '/images/default-player.svg',
    published: true,
    version: 1,
    stats: {
      matches: 50,
      innings: 45,
      notOuts: 5,
      runs: 1500,
      highestScore: 88,
      highestScoreNotOut: false,
      battingAverage: 37.5,
      ballsFaced: 1100,
      battingStrikeRate: 136.4,
      centuries: 1,
      halfCenturies: 10,
      fours: 140,
      sixes: 55,
      bowlingInnings: 40,
      ballsBowled: 840,
      runsConceded: 980,
      wickets: 55,
      bestBowling: '4/21',
      bowlingAverage: 17.8,
      bowlingEconomy: 7.0,
      bowlingStrikeRate: 15.2,
      fourWicketHauls: 1,
      fiveWicketHauls: 0,
      tenWicketHauls: 0,
      catches: 25,
      stumpings: 0,
      runOuts: 4,
      ...overrides,
    },
  };
}

function makePool(count: number): CricketCardDTO[] {
  return Array.from({ length: count }, (_, idx) =>
    makeCard(String(idx + 1).padStart(3, '0'), {
      runs: 500 + idx * 120,
      battingStrikeRate: 115 + idx * 2,
      bowlingEconomy: Number((8.5 - idx * 0.1).toFixed(2)),
      wickets: 10 + idx * 3,
      matches: 20 + idx * 2,
    })
  );
}

describe('Core Game Engine & Invariants', () => {
  it('distributes equal cards and maintains total card invariant', () => {
    const pool = makePool(24);
    const match = createMatch({
      matchId: 'm-1',
      mode: 'PRACTICE',
      rules: { ...DEFAULT_MATCH_RULES.T20I, deckSize: 10 },
      player1: {
        userId: 'u1',
        username: 'Alice',
        isAI: false,
        isGuest: false,
        rating: 1000,
        rankTier: 'Professional',
        connected: true,
      },
      player2: {
        userId: 'u2',
        username: 'Bob',
        isAI: true,
        isGuest: false,
        rating: 1000,
        rankTier: 'Professional',
        connected: true,
      },
      cardPool: pool,
      startingPlayerId: 'u1',
    });

    expect(match.player1.deck).toHaveLength(10);
    expect(match.player2.deck).toHaveLength(10);
    expect(match.prizePile).toHaveLength(0);
    assertEngineInvariants(match);
  });

  it('never leaks opponent hidden card in sanitized match state', () => {
    const pool = makePool(10);
    const match = createMatch({
      matchId: 'm-2',
      mode: 'RANKED',
      rules: { ...DEFAULT_MATCH_RULES.T20I, deckSize: 5 },
      player1: {
        userId: 'u1',
        username: 'Alice',
        isAI: false,
        isGuest: false,
        rating: 1000,
        rankTier: 'Professional',
        connected: true,
      },
      player2: {
        userId: 'u2',
        username: 'Bob',
        isAI: false,
        isGuest: false,
        rating: 1050,
        rankTier: 'Professional',
        connected: true,
      },
      cardPool: pool,
      startingPlayerId: 'u1',
    });

    const p1View = sanitizeMatchStateForPlayer(match, 'u1');
    expect(p1View.yourCurrentCard?.id).toBe(match.player1.deck[0].id);
    expect(p1View.revealedOpponentCard).toBeNull();
    expect(JSON.stringify(p1View)).not.toContain(match.player2.deck[0].serialCode);
  });

  it('resolves higher-wins and lower-wins comparisons accurately', () => {
    const pool = makePool(10);

    const match = createMatch({
      matchId: 'm-3',
      mode: 'PRACTICE',
      rules: { ...DEFAULT_MATCH_RULES.T20I, deckSize: 5 },
      player1: { userId: 'u1', username: 'A', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      player2: { userId: 'u2', username: 'B', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      cardPool: pool,
      startingPlayerId: 'u1',
    });
    match.player1.deck[0].stats.battingStrikeRate = 155.0;
    match.player2.deck[0].stats.battingStrikeRate = 130.0;

    const r1 = selectAttribute(match, { actorId: 'u1', stat: 'battingStrikeRate' });
    expect(r1.roundResult.outcome).toBe('PLAYER_1_WIN');
    expect(r1.match.player1.deck).toHaveLength(4);
    expect(r1.match.player2.deck).toHaveLength(4);
    expect(r1.match.player1.wonCards).toHaveLength(2);
    assertEngineInvariants(r1.match);

    // Lower wins check: bowlingEconomy
    r1.match.player1.deck[0].stats.bowlingEconomy = 8.2;
    r1.match.player2.deck[0].stats.bowlingEconomy = 6.4;
    const r2 = selectAttribute(r1.match, { actorId: 'u1', stat: 'bowlingEconomy' });
    expect(r2.roundResult.outcome).toBe('PLAYER_2_WIN');
    expect(r2.match.activePlayerId).toBe('u2');
    expect(r2.match.player2.wonCards).toHaveLength(2);
    assertEngineInvariants(r2.match);
  });

  it('handles ties by accumulating prize pile and awarding to next round winner', () => {
    const pool = makePool(10);
    const match = createMatch({
      matchId: 'm-tie',
      mode: 'PRACTICE',
      rules: { ...DEFAULT_MATCH_RULES.T20I, deckSize: 5 },
      player1: { userId: 'u1', username: 'A', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      player2: { userId: 'u2', username: 'B', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      cardPool: pool,
      startingPlayerId: 'u1',
    });
    match.player1.deck[0] = makeCard('T1', { runs: 2000 });
    match.player2.deck[0] = makeCard('T2', { runs: 2000 });

    const r1 = selectAttribute(match, { actorId: 'u1', stat: 'runs' });
    expect(r1.roundResult.outcome).toBe('TIE');
    expect(r1.match.prizePile).toHaveLength(2);
    expect(r1.match.activePlayerId).toBe('u1');
    assertEngineInvariants(r1.match);

    r1.match.player1.deck[0] = makeCard('W1', { runs: 3500 });
    r1.match.player2.deck[0] = makeCard('W2', { runs: 1000 });
    const r2 = selectAttribute(r1.match, { actorId: 'u1', stat: 'runs' });
    expect(r2.roundResult.outcome).toBe('PLAYER_1_WIN');
    expect(r2.roundResult.cardsTransferred).toBe(4);
    expect(r2.match.prizePile).toHaveLength(0);
    expect(r2.match.player1.wonCards).toHaveLength(4);
    expect(r2.match.player1.deck).toHaveLength(3);
    expect(r2.match.player2.deck).toHaveLength(3);
    assertEngineInvariants(r2.match);
  });

  it('rejects selecting N/A on own card and voids comparison if opponent stat is N/A', () => {
    const pool = makePool(10);
    const match = createMatch({
      matchId: 'm-na',
      mode: 'PRACTICE',
      rules: { ...DEFAULT_MATCH_RULES.T20I, deckSize: 5 },
      player1: { userId: 'u1', username: 'A', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      player2: { userId: 'u2', username: 'B', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      cardPool: pool,
      startingPlayerId: 'u1',
    });
    match.player1.deck[0] = makeCard('N1', { bowlingEconomy: null, battingStrikeRate: 140 });
    match.player2.deck[0] = makeCard('N2', { battingStrikeRate: null });

    expect(() =>
      selectAttribute(match, { actorId: 'u1', stat: 'bowlingEconomy' })
    ).toThrow(/N\/A/);

    const r1 = selectAttribute(match, { actorId: 'u1', stat: 'battingStrikeRate' });
    expect(r1.roundResult.outcome).toBe('VOID');
    expect(r1.match.player1.deck).toHaveLength(4);
    expect(r1.match.player2.deck).toHaveLength(4);
    expect(r1.match.discardedCards).toHaveLength(2);
    expect(r1.match.activePlayerId).toBe('u2');
    assertEngineInvariants(r1.match);
  });

  it('prevents out-of-turn selection and stale round double-resolution', () => {
    const pool = makePool(10);
    const match = createMatch({
      matchId: 'm-turn',
      mode: 'RANKED',
      rules: { ...DEFAULT_MATCH_RULES.T20I, deckSize: 5 },
      player1: { userId: 'u1', username: 'A', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      player2: { userId: 'u2', username: 'B', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      cardPool: pool,
      startingPlayerId: 'u1',
    });

    expect(() =>
      selectAttribute(match, { actorId: 'u2', stat: 'runs' })
    ).toThrow(/active player/i);

    const staleRoundId = match.currentRoundId;
    const r1 = selectAttribute(match, { actorId: 'u1', stat: 'runs', roundId: staleRoundId });
    expect(() =>
      selectAttribute(r1.match, { actorId: r1.match.activePlayerId, stat: 'runs', roundId: staleRoundId })
    ).toThrow(/Round ID/i);
  });

  it('completes match on surrender or disconnect forfeit and blocks further actions', () => {
    const pool = makePool(10);
    const m1 = createMatch({
      matchId: 'm-sur',
      mode: 'RANKED',
      rules: { ...DEFAULT_MATCH_RULES.T20I, deckSize: 5 },
      player1: { userId: 'u1', username: 'A', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      player2: { userId: 'u2', username: 'B', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      cardPool: pool,
      startingPlayerId: 'u1',
    });
    const surrendered = surrenderMatch(m1, 'u1');
    expect(surrendered.state).toBe('MATCH_COMPLETED');
    expect(surrendered.winnerId).toBe('u2');
    expect(surrendered.endReason).toBe('SURRENDER');
    expect(() => selectAttribute(surrendered, { actorId: 'u1', stat: 'runs' })).toThrow();

    const disconnected = forfeitByDisconnect(m1, 'u2');
    expect(disconnected.state).toBe('MATCH_COMPLETED');
    expect(disconnected.winnerId).toBe('u1');
    expect(disconnected.endReason).toBe('DISCONNECT_TIMEOUT');
  });

  it('chooses valid stats across all AI difficulty levels without inspecting opponent cards', () => {
    const pool = makePool(20);
    const aiCard = pool[18];
    for (const difficulty of ['EASY', 'MEDIUM', 'HARD', 'EXPERT'] as const) {
      const stat = chooseAIAttribute({
        difficulty,
        aiCard,
        eligiblePool: pool,
        revealedCardIds: [pool[0].id, pool[1].id],
        aiRemainingDeck: [aiCard],
      });
      expect(aiCard.stats[stat]).not.toBeNull();
    }
  });

  it('enforces no hat-trick rule (max 2 consecutive same-stat selections) and coin toss', () => {
    const pool = makePool(10);
    const match = createMatch({
      matchId: 'm-hat',
      mode: 'PRACTICE',
      rules: { ...DEFAULT_MATCH_RULES.T20I, deckSize: 5 },
      player1: { userId: 'u1', username: 'A', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      player2: { userId: 'u2', username: 'B', isAI: false, isGuest: false, rating: 1000, rankTier: 'Professional', connected: true },
      cardPool: pool,
    });

    expect(['HEADS', 'TAILS']).toContain(match.tossSide);
    expect(['u1', 'u2']).toContain(match.tossWinnerId);

    const r1 = selectAttribute(match, { actorId: match.activePlayerId, stat: 'runs' });
    const r2 = selectAttribute(r1.match, { actorId: r1.match.activePlayerId, stat: 'runs' });
    expect(r2.match.consecutiveStat).toBe('runs');
    expect(r2.match.consecutiveStatCount).toBe(2);

    expect(() =>
      selectAttribute(r2.match, { actorId: r2.match.activePlayerId, stat: 'runs' })
    ).toThrow(/No hat-trick allowed/i);
  });

  it('computes match duration timers and rarity-weighted symmetric rating deltas', () => {
    expect(getMatchDurationSecondsForDeckSize(10)).toBe(180);
    expect(getMatchDurationSecondsForDeckSize(50)).toBe(600);

    const res = calculateRarityMatchRatingDelta(
      [{ rarity: 'COMMON' }, { rarity: 'COMMON' }],
      [{ rarity: 'MYTHIC' }, { rarity: 'MYTHIC' }],
      false
    );
    expect(res.winnerDelta).toBe(14);
    expect(res.loserDelta).toBe(-14);
  });
});

describe('Elo, Ranks, Ratings & Pack Probabilities', () => {
  it('computes Elo deltas accurately for win, draw, and loss', () => {
    const win = calculateEloDelta(1000, 1000, 1, 32);
    expect(win.delta).toBe(16);
    expect(win.newRating).toBe(1016);

    const loss = calculateEloDelta(1000, 1000, 0, 32);
    expect(loss.delta).toBe(-16);
    expect(loss.newRating).toBe(984);

    const draw = calculateEloDelta(1000, 1000, 0.5, 32);
    expect(draw.delta).toBe(0);
  });

  it('maps ratings to configured 7 Ranked Leagues and computes XP level progression', () => {
    expect(getRankTierForRating(250).name).toBe('Gully League');
    expect(getRankTierForRating(750).name).toBe('Club Circuit');
    expect(getRankTierForRating(1200).name).toBe('District Shield');
    expect(getRankTierForRating(1750).name).toBe('First Class');
    expect(getRankTierForRating(2200).name).toBe('Franchise Premier');
    expect(getRankTierForRating(3500).name).toBe('International Cap');
    expect(getRankTierForRating(5200).name).toBe('Legends');

    expect(getLevelProgressFromXp(0).level).toBe(1);
    expect(getLevelProgressFromXp(100).level).toBe(2);
    expect(getLevelProgressFromXp(300).level).toBe(3);
    expect(getLevelProgressFromXp(600).level).toBe(4);
    expect(getLevelProgressFromXp(1000).level).toBe(5);
    expect(getLevelProgressFromXp(3600).level).toBe(9);

    const cardDiffRes = calculateCardDiffRankDelta(8, 2, false);
    expect(cardDiffRes.cardDiff).toBe(6);
    expect(cardDiffRes.winnerDelta).toBe(30);
    expect(cardDiffRes.loserDelta).toBe(-15);

    expect(getStatClashCommentary('battingAverage', true)).toContain('hit sixes');
    expect(getStatClashCommentary('battingAverage', false)).toContain('six against you');
    expect(getStatClashCommentary('wickets', true)).toContain('bowled your opponent');
    expect(getStatClashCommentary('wickets', false)).toContain('Bowled by opponent');
    expect(getStatClashCommentary('matches', true)).toContain('experience');
  });

  it('validates pack rarity probabilities sum to 100%', () => {
    const total = Object.values(DEFAULT_PACK_PROBABILITIES).reduce((a, b) => a + b, 0);
    expect(total).toBe(100);
  });

  it('computes overall card rating in valid 55-99 range', () => {
    const card = makeCard('R1');
    const ovr = computeOverallRating(card.stats, 'ALL_ROUNDER', 'T20I');
    expect(ovr).toBeGreaterThanOrEqual(55);
    expect(ovr).toBeLessThanOrEqual(99);
  });
});

