import crypto from 'node:crypto';
import {
  ARENA_SELECTABLE_STATS,
  getMatchDurationSecondsForDeckSize,
  MATCH_TIMING,
  STAT_DEFINITIONS,
} from '@wicket-royale/game-config';
import type {
  AIDifficulty,
  CricketCardDTO,
  GameMode,
  MatchEndReason,
  MatchLifecycleState,
  MatchRulesConfig,
  RoundResolutionDTO,
  SanitizedMatchState,
  StatKey,
} from '@wicket-royale/shared-types';

export interface EnginePlayerState {
  userId: string;
  username: string;
  isAI: boolean;
  isGuest: boolean;
  rating: number;
  rankTier: string;
  connected: boolean;
  deck: CricketCardDTO[];
  wonCards: CricketCardDTO[];
  roundsWon: number;
}

export interface EngineMatchState {
  matchId: string;
  mode: GameMode;
  state: MatchLifecycleState;
  stateVersion: number;
  rules: MatchRulesConfig;
  roundNumber: number;
  currentRoundId: string;
  activePlayerId: string;
  tossWinnerId: string;
  tossWinnerName: string;
  tossSide: 'HEADS' | 'TAILS';
  tossCompleted: boolean;
  consecutiveStat: StatKey | null;
  consecutiveStatCount: number;
  turnStartedAt: number;
  turnDeadlineAt: number;
  matchDeadlineAt: number;
  startedAt: number;
  endedAt: number | null;
  player1: EnginePlayerState;
  player2: EnginePlayerState;
  prizePile: CricketCardDTO[];
  discardedCards: CricketCardDTO[];
  revealedOpponentCardForRound: CricketCardDTO | null;
  lastRoundResult: RoundResolutionDTO | null;
  roundHistory: RoundResolutionDTO[];
  revealedCardIds: string[];
  winnerId: string | null;
  endReason: MatchEndReason | null;
  recentLogs: string[];
  totalCardsInvariant: number;
  /** Set for bot matches. Kept in the saved match because any server instance may play the bot's turn. */
  aiDifficulty?: AIDifficulty;
}

export interface CreateMatchInput {
  matchId: string;
  mode: GameMode;
  rules: MatchRulesConfig;
  player1: Omit<EnginePlayerState, 'deck' | 'wonCards' | 'roundsWon'>;
  player2: Omit<EnginePlayerState, 'deck' | 'wonCards' | 'roundsWon'>;
  cardPool: CricketCardDTO[];
  player1Deck?: CricketCardDTO[];
  player2Deck?: CricketCardDTO[];
  startingPlayerId?: string;
  now?: number;
}

export class GameEngineError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'GameEngineError';
  }
}

export function shuffleSecure<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getStatNumericValue(
  card: CricketCardDTO,
  stat: StatKey
): number | null {
  const val = card.stats[stat];
  if (val === null || val === undefined || typeof val !== 'number' || Number.isNaN(val)) {
    return null;
  }
  return val;
}

export function getBlockedStat(match: {
  consecutiveStat: StatKey | null;
  consecutiveStatCount: number;
}): StatKey | null {
  if (match.consecutiveStat && match.consecutiveStatCount >= 2) {
    return match.consecutiveStat;
  }
  return null;
}

export function getSelectableStatsForCard(
  card: CricketCardDTO,
  blockedStat: StatKey | null = null
): StatKey[] {
  const valid = ARENA_SELECTABLE_STATS.filter((stat) => {
    const def = STAT_DEFINITIONS[stat];
    if (!def.applicableFormats.includes(card.format)) return false;
    return getStatNumericValue(card, stat) !== null;
  });
  if (!blockedStat) return valid;
  const nonBlocked = valid.filter((s) => s !== blockedStat);
  return nonBlocked.length > 0 ? nonBlocked : valid;
}

export function createMatch(input: CreateMatchInput): EngineMatchState {
  const requiredCards = input.rules.deckSize * 2;
  if (input.cardPool.length < requiredCards) {
    throw new GameEngineError(
      'INSUFFICIENT_CARDS',
      `Need at least ${requiredCards} cards for deckSize=${input.rules.deckSize}, got ${input.cardPool.length}`
    );
  }

  const shuffled = shuffleSecure(input.cardPool).slice(0, requiredCards);
  const p1Deck =
    input.player1Deck && input.player1Deck.length >= input.rules.deckSize
      ? shuffleSecure(input.player1Deck).slice(0, input.rules.deckSize)
      : shuffled.slice(0, input.rules.deckSize);
  const p1Ids = new Set(p1Deck.map((c) => c.id));
  const p2FallbackPool = shuffleSecure(input.cardPool.filter((c) => !p1Ids.has(c.id)));
  const p2Deck =
    input.player2Deck && input.player2Deck.length >= input.rules.deckSize
      ? shuffleSecure(input.player2Deck).slice(0, input.rules.deckSize)
      : p2FallbackPool.length >= input.rules.deckSize
      ? p2FallbackPool.slice(0, input.rules.deckSize)
      : shuffled.slice(input.rules.deckSize, requiredCards);
  const now = input.now ?? Date.now();

  // Coin toss determines first choice
  const tossRoll = crypto.randomInt(0, 2);
  const tossSide: 'HEADS' | 'TAILS' = tossRoll === 0 ? 'HEADS' : 'TAILS';
  const tossWinner = tossRoll === 0 ? input.player1 : input.player2;
  const startingPlayerId = input.startingPlayerId ?? tossWinner.userId;

  const durationSeconds =
    input.rules.maxDurationSeconds > 0
      ? input.rules.maxDurationSeconds
      : getMatchDurationSecondsForDeckSize(input.rules.deckSize);

  const rules: MatchRulesConfig = {
    ...input.rules,
    maxDurationSeconds: durationSeconds,
  };

  const timerMs = rules.turnTimerSeconds > 0 ? rules.turnTimerSeconds * 1000 : 0;

  return {
    matchId: input.matchId,
    mode: input.mode,
    state: 'WAITING_FOR_SELECTION',
    stateVersion: 1,
    rules,
    roundNumber: 1,
    currentRoundId: crypto.randomUUID(),
    activePlayerId: startingPlayerId,
    tossWinnerId: startingPlayerId,
    tossWinnerName:
      startingPlayerId === input.player1.userId
        ? input.player1.username
        : input.player2.username,
    tossSide,
    tossCompleted: Boolean(input.startingPlayerId),
    consecutiveStat: null,
    consecutiveStatCount: 0,
    turnStartedAt: now,
    turnDeadlineAt: timerMs > 0 ? now + timerMs : 0,
    matchDeadlineAt: durationSeconds > 0 ? now + durationSeconds * 1000 : 0,
    startedAt: now,
    endedAt: null,
    player1: {
      ...input.player1,
      deck: p1Deck,
      wonCards: [],
      roundsWon: 0,
    },
    player2: {
      ...input.player2,
      deck: p2Deck,
      wonCards: [],
      roundsWon: 0,
    },
    prizePile: [],
    discardedCards: [],
    revealedOpponentCardForRound: null,
    lastRoundResult: null,
    roundHistory: [],
    revealedCardIds: [],
    winnerId: null,
    endReason: null,
    recentLogs: [
      `Coin Toss (${tossSide}): ${
        startingPlayerId === input.player1.userId
          ? input.player1.username
          : input.player2.username
      } won the toss and calls first!`,
      `Match initialized (${input.mode} • ${rules.format} • ${rules.deckSize} single-use cards each).`,
    ],
    totalCardsInvariant: requiredCards,
  };
}

/** Record the toss. Clocks start when round 1 does, not while the result is being shown. */
export function applyToss(
  match: EngineMatchState,
  input: { side: 'HEADS' | 'TAILS'; winnerId: string; now: number }
): EngineMatchState {
  if (match.tossCompleted) return match;
  const winner = input.winnerId === match.player1.userId ? match.player1 : match.player2;
  return startClocksAt(
    {
      ...match,
      stateVersion: match.stateVersion + 1,
      tossSide: input.side,
      tossWinnerId: winner.userId,
      tossWinnerName: winner.username,
      tossCompleted: true,
      activePlayerId: winner.userId,
      recentLogs: [
        `Coin Toss (${input.side}): ${winner.username} won the toss and gets the first try!`,
        ...match.recentLogs.filter((l) => !l.startsWith('Coin Toss')),
      ].slice(0, 20),
    },
    input.now + MATCH_TIMING.TOSS_RESULT_MS
  );
}

/** Set when round 1 starts. The match and turn clocks count from this moment. */
export function startClocksAt(match: EngineMatchState, startAt: number): EngineMatchState {
  const turnMs = match.rules.turnTimerSeconds * 1000;
  return {
    ...match,
    startedAt: startAt,
    turnStartedAt: startAt,
    turnDeadlineAt: turnMs > 0 ? startAt + turnMs : 0,
    matchDeadlineAt:
      match.rules.maxDurationSeconds > 0 ? startAt + match.rules.maxDurationSeconds * 1000 : 0,
  };
}

export function isBotTurn(match: EngineMatchState): boolean {
  const active = match.activePlayerId === match.player1.userId ? match.player1 : match.player2;
  return active.isAI;
}

/** When the match next has to move by itself, or null if it is waiting for a person with no time limit. */
export function nextAutomaticActionAt(match: EngineMatchState): number | null {
  if (!match.tossCompleted || match.state !== 'WAITING_FOR_SELECTION') return null;
  const turnAt = isBotTurn(match)
    ? match.turnStartedAt + MATCH_TIMING.BOT_THINK_MS
    : match.turnDeadlineAt > 0
    ? match.turnDeadlineAt + MATCH_TIMING.LATE_CHOICE_GRACE_MS
    : Infinity;
  const endAt = match.matchDeadlineAt > 0 ? match.matchDeadlineAt : Infinity;
  const due = Math.min(turnAt, endAt);
  return Number.isFinite(due) ? due : null;
}

export function assertEngineInvariants(match: EngineMatchState): void {
  const allCards = [
    ...match.player1.deck,
    ...match.player1.wonCards,
    ...match.player2.deck,
    ...match.player2.wonCards,
    ...match.prizePile,
    ...match.discardedCards,
  ];
  if (allCards.length !== match.totalCardsInvariant) {
    throw new GameEngineError(
      'INVARIANT_CARD_COUNT',
      `Card count mismatch: expected ${match.totalCardsInvariant}, got ${allCards.length}`
    );
  }
  const uniqueIds = new Set(allCards.map((c) => c.id));
  if (uniqueIds.size !== match.totalCardsInvariant) {
    throw new GameEngineError(
      'INVARIANT_DUPLICATE_CARD',
      'Duplicate card detected in match decks/piles'
    );
  }
}

export interface SelectAttributeInput {
  actorId: string;
  stat: StatKey;
  roundId?: string;
  now?: number;
}

export function selectAttribute(
  match: EngineMatchState,
  input: SelectAttributeInput
): { match: EngineMatchState; roundResult: RoundResolutionDTO } {
  if (match.state === 'MATCH_COMPLETED' || match.state === 'MATCH_CANCELLED') {
    throw new GameEngineError('MATCH_ENDED', 'Cannot act on a completed or cancelled match');
  }
  if (match.state !== 'WAITING_FOR_SELECTION') {
    throw new GameEngineError(
      'INVALID_STATE',
      `Cannot select attribute in state ${match.state}`
    );
  }
  if (input.actorId !== match.activePlayerId) {
    throw new GameEngineError('NOT_YOUR_TURN', 'Only the active player can select a statistic');
  }
  if (input.roundId && input.roundId !== match.currentRoundId) {
    throw new GameEngineError('STALE_ROUND', 'Round ID does not match current round');
  }

  const statDef = STAT_DEFINITIONS[input.stat];
  if (!statDef || !statDef.applicableFormats.includes(match.rules.format)) {
    throw new GameEngineError(
      'INVALID_STAT',
      `Statistic ${input.stat} is not valid for ${match.rules.format}`
    );
  }

  const p1Card = match.player1.deck[0];
  const p2Card = match.player2.deck[0];
  if (!p1Card || !p2Card) {
    throw new GameEngineError('EMPTY_DECK', 'Cannot resolve round when a player has no cards');
  }

  const isP1Active = input.actorId === match.player1.userId;
  const activeCard = isP1Active ? p1Card : p2Card;
  const activeVal = getStatNumericValue(activeCard, input.stat);
  if (activeVal === null) {
    throw new GameEngineError(
      'NULL_STAT_SELECTION',
      `Statistic ${statDef.label} is N/A on your current card`
    );
  }

  // No Hat-Trick Rule: maximum 2 consecutive selections of the same stat
  const blocked = getBlockedStat(match);
  if (blocked === input.stat) {
    const alternatives = getSelectableStatsForCard(activeCard, blocked);
    if (alternatives.some((s) => s !== blocked)) {
      throw new GameEngineError(
        'HAT_TRICK_BLOCKED',
        `No hat-trick allowed: ${statDef.label} was used twice in a row. Choose another statistic.`
      );
    }
  }

  const now = input.now ?? Date.now();
  const p1Val = getStatNumericValue(p1Card, input.stat);
  const p2Val = getStatNumericValue(p2Card, input.stat);

  // Single-use rule: remove played cards from playable hands; never re-add to deck!
  const nextP1Deck = match.player1.deck.slice(1);
  const nextP2Deck = match.player2.deck.slice(1);
  const nextP1Won = [...match.player1.wonCards];
  const nextP2Won = [...match.player2.wonCards];
  let nextPrizePile = [...match.prizePile];
  const nextDiscarded = [...match.discardedCards];
  let nextP1Wins = match.player1.roundsWon;
  let nextP2Wins = match.player2.roundsWon;

  let outcome: RoundResolutionDTO['outcome'];
  let winnerId: string | null = null;
  let nextActivePlayerId = match.activePlayerId;
  let cardsTransferred = 0;

  if (p1Val === null || p2Val === null) {
    // Missing statistic on opponent card -> VOID comparison; single-use cards are retired
    outcome = 'VOID';
    nextDiscarded.push(p1Card, p2Card);
    nextActivePlayerId = isP1Active ? match.player2.userId : match.player1.userId;
  } else if (p1Val === p2Val) {
    outcome = 'TIE';
    nextPrizePile.push(p1Card, p2Card);
    if (match.rules.tieRule === 'ALTERNATE_PLAYER') {
      nextActivePlayerId = isP1Active ? match.player2.userId : match.player1.userId;
    }
  } else {
    const p1Wins = statDef.direction === 'HIGH' ? p1Val > p2Val : p1Val < p2Val;
    if (p1Wins) {
      outcome = 'PLAYER_1_WIN';
      winnerId = match.player1.userId;
      const wonCards = [p1Card, p2Card, ...nextPrizePile];
      cardsTransferred = wonCards.length;
      nextP1Won.push(...wonCards);
      nextPrizePile = [];
      nextP1Wins += 1;
      nextActivePlayerId = match.player1.userId;
    } else {
      outcome = 'PLAYER_2_WIN';
      winnerId = match.player2.userId;
      const wonCards = [p2Card, p1Card, ...nextPrizePile];
      cardsTransferred = wonCards.length;
      nextP2Won.push(...wonCards);
      nextPrizePile = [];
      nextP2Wins += 1;
      nextActivePlayerId = match.player2.userId;
    }
  }

  const nextConsecutiveStat = input.stat;
  const nextConsecutiveCount =
    match.consecutiveStat === input.stat ? match.consecutiveStatCount + 1 : 1;

  const roundResult: RoundResolutionDTO = {
    roundId: match.currentRoundId,
    roundNumber: match.roundNumber,
    activePlayerId: match.activePlayerId,
    selectedStat: input.stat,
    direction: statDef.direction,
    player1Card: p1Card,
    player2Card: p2Card,
    player1Value: p1Val,
    player2Value: p2Val,
    outcome,
    winnerId,
    prizePileCountAfter: nextPrizePile.length,
    cardsTransferred,
    timestamp: new Date(now).toISOString(),
  };

  // Match ends when hands are exhausted or maxRounds reached
  let nextState: MatchLifecycleState = 'WAITING_FOR_SELECTION';
  let matchWinnerId: string | null = null;
  let endReason: MatchEndReason | null = null;
  let endedAt: number | null = null;

  const handsExhausted = nextP1Deck.length === 0 || nextP2Deck.length === 0;
  if (handsExhausted || match.roundNumber >= match.rules.maxRounds) {
    nextState = 'MATCH_COMPLETED';
    endReason = handsExhausted ? 'ALL_CARDS_COLLECTED' : 'MAX_ROUNDS_REACHED';
    endedAt = now;
    // Any remaining unplayed cards + wonCards determine final score (if tie on last round, remaining prizePile stays unallocated)
    const p1Total = nextP1Won.length + nextP1Deck.length;
    const p2Total = nextP2Won.length + nextP2Deck.length;
    if (p1Total > p2Total) matchWinnerId = match.player1.userId;
    else if (p2Total > p1Total) matchWinnerId = match.player2.userId;
    else matchWinnerId = null;
  }

  const logEntry = formatRoundLog(roundResult, match.player1.username, match.player2.username);
  const revealedSet = new Set(match.revealedCardIds);
  revealedSet.add(p1Card.id);
  revealedSet.add(p2Card.id);

  const timerMs =
    match.rules.turnTimerSeconds > 0 ? match.rules.turnTimerSeconds * 1000 : 0;

  const nextTurnAt = now + MATCH_TIMING.ROUND_REVEAL_MS;
  const updatedMatch: EngineMatchState = {
    ...match,
    state: nextState,
    stateVersion: match.stateVersion + 1,
    roundNumber: nextState === 'MATCH_COMPLETED' ? match.roundNumber : match.roundNumber + 1,
    currentRoundId: crypto.randomUUID(),
    activePlayerId: nextActivePlayerId,
    consecutiveStat: nextConsecutiveStat,
    consecutiveStatCount: nextConsecutiveCount,
    // The next turn starts after the reveal, so seeing the result never costs thinking time.
    turnStartedAt: nextTurnAt,
    turnDeadlineAt: nextState === 'MATCH_COMPLETED' || timerMs === 0 ? 0 : nextTurnAt + timerMs,
    endedAt,
    player1: {
      ...match.player1,
      deck: nextP1Deck,
      wonCards: nextP1Won,
      roundsWon: nextP1Wins,
    },
    player2: {
      ...match.player2,
      deck: nextP2Deck,
      wonCards: nextP2Won,
      roundsWon: nextP2Wins,
    },
    prizePile: nextPrizePile,
    discardedCards: nextDiscarded,
    revealedOpponentCardForRound: null,
    lastRoundResult: roundResult,
    roundHistory: [...match.roundHistory, roundResult],
    revealedCardIds: Array.from(revealedSet),
    winnerId: matchWinnerId,
    endReason,
    recentLogs: [logEntry, ...match.recentLogs].slice(0, 20),
  };

  assertEngineInvariants(updatedMatch);
  return { match: updatedMatch, roundResult };
}

export function expireMatchByDuration(
  match: EngineMatchState,
  now: number = Date.now()
): EngineMatchState {
  if (match.state === 'MATCH_COMPLETED' || match.state === 'MATCH_CANCELLED') {
    return match;
  }
  const p1Total = match.player1.wonCards.length + match.player1.deck.length;
  const p2Total = match.player2.wonCards.length + match.player2.deck.length;
  const winnerId =
    p1Total > p2Total
      ? match.player1.userId
      : p2Total > p1Total
      ? match.player2.userId
      : null;

  return {
    ...match,
    state: 'MATCH_COMPLETED',
    stateVersion: match.stateVersion + 1,
    endedAt: now,
    turnDeadlineAt: 0,
    winnerId,
    endReason: 'MAX_DURATION_REACHED',
    recentLogs: ['Match timer expired — winner decided by card count.', ...match.recentLogs].slice(
      0,
      20
    ),
  };
}

export function handleTurnTimeout(
  match: EngineMatchState,
  now: number = Date.now()
): { match: EngineMatchState; roundResult: RoundResolutionDTO } {
  const activePlayer =
    match.activePlayerId === match.player1.userId ? match.player1 : match.player2;
  const topCard = activePlayer.deck[0];
  if (!topCard) {
    throw new GameEngineError('EMPTY_DECK', 'Active player has no cards on timeout');
  }
  const blocked = getBlockedStat(match);
  const selectable = getSelectableStatsForCard(topCard, blocked);
  const fallbackStat = selectable[0] ?? 'matches';
  return selectAttribute(match, {
    actorId: match.activePlayerId,
    stat: fallbackStat,
    roundId: match.currentRoundId,
    now,
  });
}

export function surrenderMatch(
  match: EngineMatchState,
  surrenderingUserId: string,
  now: number = Date.now()
): EngineMatchState {
  if (match.state === 'MATCH_COMPLETED' || match.state === 'MATCH_CANCELLED') {
    throw new GameEngineError('MATCH_ENDED', 'Match is already finished');
  }
  const isP1 = surrenderingUserId === match.player1.userId;
  const isP2 = surrenderingUserId === match.player2.userId;
  if (!isP1 && !isP2) {
    throw new GameEngineError('FORBIDDEN', 'User is not a participant in this match');
  }
  const winnerId = isP1 ? match.player2.userId : match.player1.userId;
  const surrenderingName = isP1 ? match.player1.username : match.player2.username;

  return {
    ...match,
    state: 'MATCH_COMPLETED',
    stateVersion: match.stateVersion + 1,
    endedAt: now,
    turnDeadlineAt: 0,
    winnerId,
    endReason: 'SURRENDER',
    recentLogs: [`${surrenderingName} surrendered the match.`, ...match.recentLogs].slice(0, 20),
  };
}

export function forfeitByDisconnect(
  match: EngineMatchState,
  disconnectedUserId: string,
  now: number = Date.now()
): EngineMatchState {
  if (match.state === 'MATCH_COMPLETED' || match.state === 'MATCH_CANCELLED') {
    return match;
  }
  const isP1 = disconnectedUserId === match.player1.userId;
  const winnerId = isP1 ? match.player2.userId : match.player1.userId;
  const name = isP1 ? match.player1.username : match.player2.username;
  return {
    ...match,
    state: 'MATCH_COMPLETED',
    stateVersion: match.stateVersion + 1,
    endedAt: now,
    turnDeadlineAt: 0,
    winnerId,
    endReason: 'DISCONNECT_TIMEOUT',
    recentLogs: [`${name} exceeded disconnection grace period.`, ...match.recentLogs].slice(0, 20),
  };
}

export function sanitizeMatchStateForPlayer(
  match: EngineMatchState,
  viewerUserId: string,
  tutorialHint?: string
): SanitizedMatchState {
  const isP1 = viewerUserId === match.player1.userId;
  const isP2 = viewerUserId === match.player2.userId;
  if (!isP1 && !isP2) {
    throw new GameEngineError('FORBIDDEN', 'Viewer is not a participant in this match');
  }

  const you = isP1 ? match.player1 : match.player2;
  const opp = isP1 ? match.player2 : match.player1;

  return {
    matchId: match.matchId,
    mode: match.mode,
    state: match.state,
    stateVersion: match.stateVersion,
    isPlayer1: isP1,
    rules: match.rules,
    roundNumber: match.roundNumber,
    currentRoundId: match.currentRoundId,
    activePlayerId: match.activePlayerId,
    tossWinnerId: match.tossWinnerId,
    tossWinnerName: match.tossWinnerName,
    tossSide: match.tossSide,
    tossCompleted: match.tossCompleted,
    blockedStat: getBlockedStat(match),
    consecutiveStat: match.consecutiveStat,
    consecutiveStatCount: match.consecutiveStatCount,
    turnStartedAt: match.turnStartedAt,
    turnDeadlineAt: match.turnDeadlineAt,
    matchDeadlineAt: match.matchDeadlineAt,
    serverNow: Date.now(),
    prizePileCount: match.prizePile.length,
    you: {
      userId: you.userId,
      username: you.username,
      isAI: you.isAI,
      isGuest: you.isGuest,
      rating: you.rating,
      rankTier: you.rankTier,
      connected: you.connected,
      cardsRemaining: you.deck.length,
      cardsWon: you.wonCards.length,
      roundsWon: you.roundsWon,
    },
    opponent: {
      userId: opp.userId,
      username: opp.username,
      isAI: opp.isAI,
      isGuest: opp.isGuest,
      rating: opp.rating,
      rankTier: opp.rankTier,
      connected: opp.connected,
      cardsRemaining: opp.deck.length,
      cardsWon: opp.wonCards.length,
      roundsWon: opp.roundsWon,
    },
    yourCurrentCard: you.deck[0] ?? null,
    revealedOpponentCard: null,
    lastRoundResult: match.lastRoundResult,
    winnerId: match.winnerId,
    endReason: match.endReason,
    recentLogs: match.recentLogs,
    tutorialHint,
  };
}

function formatRoundLog(
  r: RoundResolutionDTO,
  p1Name: string,
  p2Name: string
): string {
  const def = STAT_DEFINITIONS[r.selectedStat];
  const v1 = r.player1Value ?? 'N/A';
  const v2 = r.player2Value ?? 'N/A';
  if (r.outcome === 'VOID') {
    return `R${r.roundNumber}: Voided on ${def.shortLabel} (${v1} vs ${v2}) — Cards retired`;
  }
  if (r.outcome === 'TIE') {
    return `R${r.roundNumber}: Tied on ${def.shortLabel} (${v1} vs ${v2}) → Prize Pile (${r.prizePileCountAfter})`;
  }
  const winnerName = r.outcome === 'PLAYER_1_WIN' ? p1Name : p2Name;
  return `R${r.roundNumber}: ${winnerName} won on ${def.shortLabel} (${v1} vs ${v2})`;
}
