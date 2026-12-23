import crypto from 'node:crypto';
import type { Server as SocketIOServer } from 'socket.io';
import {
  calculateCardDiffRankDelta,
  DEFAULT_MATCH_RULES,
  getLevelProgressFromXp,
  getMatchDurationSecondsForDeckSize,
  getRankTierForRating,
  REWARD_CONFIG,
} from '@wicket-royale/game-config';
import {
  applyToss,
  chooseAIAttribute,
  createMatch,
  expireMatchByDuration,
  forfeitByDisconnect,
  generateTutorialHint,
  getBlockedStat,
  handleTurnTimeout,
  isBotTurn,
  nextAutomaticActionAt,
  sanitizeMatchStateForPlayer,
  selectAttribute,
  startClocksAt,
  surrenderMatch,
  type EngineMatchState,
} from '@wicket-royale/game-engine';
import type {
  AIDifficulty,
  CricketCardDTO,
  CricketFormat,
  GameMode,
  RoundResolutionDTO,
  StatKey,
} from '@wicket-royale/shared-types';
import { MatchModel, MatchRoundModel, RatingHistoryModel, RatingModel } from '../models/Gameplay.js';
import { WalletModel, WalletTransactionModel } from '../models/Economy.js';
import { UserModel } from '../models/User.js';
import { logger } from '../config/logger.js';
import { getEligibleCardPool, getPlayerOwnedCardsForMatch } from './card.service.js';
import { AppError } from '../utils/response.js';

/** A player whose client has not asked for the match for this long is shown as reconnecting. */
const PRESENCE_TIMEOUT_MS = 12_000;
const PRESENCE_WRITE_MS = 4_000;
const MAX_SAVE_ATTEMPTS = 6;

interface LoadedMatch {
  engine: EngineMatchState;
  rewardsProcessed: boolean;
}

/**
 * The saved match in MongoDB is the only source of truth.
 *
 * On Vercel, requests for one match can reach different server instances, and an instance may be paused
 * between requests. So nothing here relies on memory or on timers firing: every request first plays any
 * move that is already due (`advance`), then saves only if nobody else changed the match meanwhile.
 * Timers are just a convenience that pushes updates sooner while an instance stays awake.
 */
class MatchService {
  private wakeTimers = new Map<string, NodeJS.Timeout>();
  private io: SocketIOServer | null = null;

  attachSocketServer(io: SocketIOServer) {
    this.io = io;
  }

  getActiveMatchCount(): Promise<number> {
    return MatchModel.countDocuments({
      state: 'WAITING_FOR_SELECTION',
      updatedAt: { $gte: new Date(Date.now() - 15 * 60 * 1000) },
    });
  }

  async startPracticeMatch(params: {
    userId: string;
    username: string;
    isGuest: boolean;
    format: CricketFormat;
    deckSize: 5 | 10 | 15 | 20;
    difficulty: AIDifficulty;
    isTutorial?: boolean;
    turnTimerSeconds?: number;
    competitionCategory?: 'MENS' | 'WOMENS';
    roleFilter?: 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKETKEEPER';
    legendsOnly?: boolean;
    modernEraOnly?: boolean;
    playerCountry?: string;
    opponentCountry?: string;
  }) {
    let pool: CricketCardDTO[] = [];
    if (params.playerCountry && params.opponentCountry) {
      const [pPool, oPool] = await Promise.all([
        getEligibleCardPool({
          format: params.format,
          countryCode: params.playerCountry,
          competitionCategory: params.competitionCategory,
        }),
        getEligibleCardPool({
          format: params.format,
          countryCode: params.opponentCountry,
          competitionCategory: params.competitionCategory,
        }),
      ]);
      pool = [...pPool.slice(0, params.deckSize), ...oPool.slice(0, params.deckSize)];
    } else {
      pool = await getEligibleCardPool({
        format: params.format,
        competitionCategory: params.competitionCategory,
        role: params.roleFilter,
        legendsOnly: params.legendsOnly,
        modernEraOnly: params.modernEraOnly,
      });
    }
    if (pool.length < params.deckSize * 2) {
      pool = await getEligibleCardPool({
        competitionCategory: params.competitionCategory,
        role: params.roleFilter,
        legendsOnly: params.legendsOnly,
      });
    }
    if (pool.length < params.deckSize * 2) {
      pool = await getEligibleCardPool({ format: params.format });
    }
    if (pool.length < params.deckSize * 2) {
      pool = await getEligibleCardPool({});
    }
    if (pool.length < params.deckSize * 2) {
      throw new AppError(400, 'INSUFFICIENT_CARDS', 'Not enough published cards to start match');
    }

    const matchId = `WR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const baseRules = DEFAULT_MATCH_RULES[params.format];
    const rules = {
      ...baseRules,
      deckSize: params.deckSize,
      maxDurationSeconds: getMatchDurationSecondsForDeckSize(params.deckSize),
      turnTimerSeconds: params.turnTimerSeconds ?? baseRules.turnTimerSeconds,
    };

    const mode: GameMode = params.isTutorial
      ? 'TUTORIAL'
      : params.competitionCategory === 'WOMENS'
      ? 'WOMENS_BATTLE'
      : params.playerCountry && params.opponentCountry
      ? 'COUNTRY_VS_COUNTRY'
      : params.legendsOnly
      ? 'LEGENDS'
      : params.modernEraOnly
      ? 'MODERN_ERA'
      : params.roleFilter === 'BATSMAN'
      ? 'BATSMEN_BATTLE'
      : params.roleFilter === 'BOWLER'
      ? 'BOWLERS_BATTLE'
      : params.roleFilter === 'ALL_ROUNDER'
      ? 'ALL_ROUNDERS_BATTLE'
      : params.roleFilter === 'WICKETKEEPER'
      ? 'WICKETKEEPERS_BATTLE'
      : 'PRACTICE';
    const player1Deck =
      !params.isGuest && !params.isTutorial
        ? await getPlayerOwnedCardsForMatch(params.userId, params.deckSize, params.format)
        : undefined;

    const engine = createMatch({
      matchId,
      mode,
      rules,
      player1: {
        userId: params.userId,
        username: params.username,
        isAI: false,
        isGuest: params.isGuest,
        rating: 0,
        rankTier: getRankTierForRating(0).name,
        connected: true,
      },
      player2: {
        userId: `AI_${params.difficulty}`,
        username: `WicketBot (${params.difficulty})`,
        isAI: true,
        isGuest: false,
        rating: params.difficulty === 'EXPERT' ? 1750 : params.difficulty === 'HARD' ? 1450 : 1050,
        rankTier: params.difficulty === 'EXPERT' ? 'Legend' : 'Professional',
        connected: true,
      },
      cardPool: pool,
      player1Deck,
      startingPlayerId: params.isTutorial ? params.userId : undefined,
    });

    engine.aiDifficulty = params.difficulty;
    await this.createSavedMatch(engine);
    return this.getSanitizedState(matchId, params.userId);
  }

  async startBotFallbackMatch(params: {
    userId: string;
    username: string;
    rating: number;
    isGuest: boolean;
    mode: 'QUICK_PLAY' | 'RANKED';
    format: CricketFormat;
    deckSize: 5 | 10 | 15 | 20;
    turnTimerSeconds?: number;
  }): Promise<{ matchId: string; botUsername: string; botRating: number }> {
    let pool = await getEligibleCardPool({ format: params.format });
    if (pool.length < params.deckSize * 2) {
      pool = await getEligibleCardPool({});
    }
    if (pool.length < params.deckSize * 2) {
      throw new AppError(400, 'INSUFFICIENT_CARDS', 'Not enough published cards to start match');
    }

    const delta = crypto.randomInt(-50, 51);
    const botRating = Math.max(0, params.rating + delta);
    const difficulty: AIDifficulty =
      botRating >= 1500
        ? 'EXPERT'
        : botRating >= 1200
        ? 'HARD'
        : botRating >= 900
        ? 'MEDIUM'
        : 'EASY';

    const humanLikeNames = [
      'Aarav_Sharma',
      'Liam_Taylor',
      'Rohan_K',
      'Oliver_Grant',
      'Devon_Brooks',
      'Kusal_Perera',
      'Siddharth_R',
      'Callum_Reed',
      'Ishaan_Verma',
      'Ethan_Ward',
      'Vikram_Royale',
      'AussiePace99',
    ];
    const botUsername = humanLikeNames[crypto.randomInt(0, humanLikeNames.length)];
    const botUserId = `AI_BOT_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const matchId = `WR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const baseRules = DEFAULT_MATCH_RULES[params.format];
    const rules = {
      ...baseRules,
      deckSize: params.deckSize,
      maxDurationSeconds: getMatchDurationSecondsForDeckSize(params.deckSize),
      turnTimerSeconds: params.turnTimerSeconds ?? baseRules.turnTimerSeconds,
    };

    const player1Deck = !params.isGuest
      ? await getPlayerOwnedCardsForMatch(params.userId, params.deckSize, params.format)
      : undefined;

    const engine = createMatch({
      matchId,
      mode: params.mode,
      rules,
      player1: {
        userId: params.userId,
        username: params.username,
        isAI: false,
        isGuest: params.isGuest,
        rating: params.rating,
        rankTier: getRankTierForRating(params.rating).name,
        connected: true,
      },
      player2: {
        userId: botUserId,
        username: botUsername,
        isAI: true,
        isGuest: false,
        rating: botRating,
        rankTier: getRankTierForRating(botRating).name,
        connected: true,
      },
      cardPool: pool,
      player1Deck,
    });

    engine.aiDifficulty = difficulty;
    await this.createSavedMatch(engine);

    return { matchId, botUsername, botRating };
  }

  async startMultiplayerMatch(params: {
    mode: GameMode;
    format: CricketFormat;
    deckSize: 5 | 10 | 15 | 20;
    turnTimerSeconds: number;
    player1: { userId: string; username: string; rating: number; isGuest: boolean };
    player2: { userId: string; username: string; rating: number; isGuest: boolean };
    countryRestriction?: string | null;
    rarityRestriction?: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC' | null;
  }): Promise<string> {
    let pool = await getEligibleCardPool({
      format: params.format,
      countryCode: params.countryRestriction,
      rarity: params.rarityRestriction,
    });
    if (pool.length < params.deckSize * 2) {
      pool = await getEligibleCardPool({ format: params.format });
    }
    if (pool.length < params.deckSize * 2) {
      pool = await getEligibleCardPool({});
    }
    if (pool.length < params.deckSize * 2) {
      throw new AppError(400, 'INSUFFICIENT_CARDS', 'Not enough cards for multiplayer match');
    }

    const [player1Deck, player2Deck] = await Promise.all([
      !params.player1.isGuest
        ? getPlayerOwnedCardsForMatch(params.player1.userId, params.deckSize, params.format)
        : Promise.resolve(undefined),
      !params.player2.isGuest
        ? getPlayerOwnedCardsForMatch(params.player2.userId, params.deckSize, params.format)
        : Promise.resolve(undefined),
    ]);

    const matchId = `WR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const baseRules = DEFAULT_MATCH_RULES[params.format];
    const engine = createMatch({
      matchId,
      mode: params.mode,
      rules: {
        ...baseRules,
        deckSize: params.deckSize,
        maxDurationSeconds: getMatchDurationSecondsForDeckSize(params.deckSize),
        turnTimerSeconds: params.turnTimerSeconds,
      },
      player1: {
        ...params.player1,
        isAI: false,
        rankTier: getRankTierForRating(params.player1.rating).name,
        connected: true,
      },
      player2: {
        ...params.player2,
        isAI: false,
        rankTier: getRankTierForRating(params.player2.rating).name,
        connected: true,
      },
      cardPool: pool,
      player1Deck,
      player2Deck,
    });

    await this.createSavedMatch(engine);
    this.broadcastMatchState(engine);
    return matchId;
  }

  async performPreMatchToss(matchId: string, userId: string, call: 'HEADS' | 'TAILS') {
    const engine = await this.update(matchId, (match, now) => {
      this.assertParticipant(match, userId);
      if (match.tossCompleted) return null;
      const side = crypto.randomInt(0, 2) === 0 ? 'HEADS' : 'TAILS';
      const other =
        match.player1.userId === userId ? match.player2.userId : match.player1.userId;
      return applyToss(match, { side, winnerId: side === call ? userId : other, now });
    });
    return this.toClientState(engine, userId);
  }

  /** The player pressed "Start Round 1". Only a bot can be made to start early; a person gets the full wait. */
  async beginFirstRound(matchId: string, userId: string) {
    const engine = await this.update(matchId, (match, now) => {
      this.assertParticipant(match, userId);
      const againstBot = match.player1.isAI || match.player2.isAI;
      const waiting =
        match.tossCompleted && match.roundHistory.length === 0 && match.turnStartedAt > now;
      if (!againstBot || !waiting) return null;
      return { ...startClocksAt(match, now), stateVersion: match.stateVersion + 1 };
    });
    return this.toClientState(engine, userId);
  }

  async getSanitizedState(matchId: string, viewerUserId: string) {
    const engine = await this.update(matchId, (match) => {
      this.assertParticipant(match, viewerUserId);
      return null;
    });
    await this.markSeen(matchId, viewerUserId);
    return this.toClientState(engine, viewerUserId);
  }

  async submitAttributeSelection(params: {
    matchId: string;
    actorId: string;
    stat: StatKey;
    roundId?: string;
  }) {
    const engine = await this.update(params.matchId, (match, now) => {
      this.assertParticipant(match, params.actorId);
      if (!match.tossCompleted) {
        throw new AppError(409, 'TOSS_PENDING', 'Finish the coin toss first');
      }
      return selectAttribute(match, {
        actorId: params.actorId,
        stat: params.stat,
        roundId: params.roundId,
        now,
      }).match;
    });
    return this.toClientState(engine, params.actorId);
  }

  async surrender(matchId: string, userId: string) {
    const engine = await this.update(matchId, (match, now) => {
      this.assertParticipant(match, userId);
      return match.state === 'MATCH_COMPLETED' ? null : surrenderMatch(match, userId, now);
    });
    return this.toClientState(engine, userId);
  }

  /**
   * A dropped live connection is normal on serverless hosting, and the client keeps playing over HTTP.
   * So a player forfeits only if their client has really gone quiet for the whole grace period.
   */
  handlePlayerDisconnect(matchId: string, userId: string) {
    void this.load(matchId)
      .then(({ engine }) => {
        if (engine.state === 'MATCH_COMPLETED' || engine.player1.isAI || engine.player2.isAI) return;
        const graceMs = engine.rules.disconnectGraceSeconds * 1000;
        const timer = setTimeout(() => void this.forfeitIfGone(matchId, userId, graceMs), graceMs);
        timer.unref();
      })
      .catch((err) => logger.warn({ err, matchId }, 'Could not check a disconnected player'));
  }

  handlePlayerReconnect(matchId: string, userId: string) {
    void this.markSeen(matchId, userId, true).catch((err) =>
      logger.warn({ err, matchId }, 'Could not record a reconnected player')
    );
    this.io?.to(`match:${matchId}`).emit('match:opponent-reconnected', { userId });
  }

  private async forfeitIfGone(matchId: string, userId: string, graceMs: number) {
    try {
      const doc = await MatchModel.findOne({ matchId }).select('lastSeen').lean();
      if (Date.now() - Number(doc?.lastSeen?.[userId] ?? 0) < graceMs) return;
      await this.update(matchId, (match, now) =>
        match.state === 'MATCH_COMPLETED' ? null : forfeitByDisconnect(match, userId, now)
      );
    } catch (err) {
      logger.error({ err, matchId }, 'Could not process a disconnect');
    }
  }

  private assertParticipant(match: EngineMatchState, userId: string) {
    if (match.player1.userId !== userId && match.player2.userId !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'Not a participant in this match');
    }
  }

  private async load(matchId: string): Promise<LoadedMatch> {
    const doc = await MatchModel.findOne({ matchId })
      .select('snapshotJson lastSeen rewardsProcessed')
      .lean();
    if (!doc?.snapshotJson) {
      throw new AppError(404, 'MATCH_NOT_FOUND', 'Match not found');
    }
    const engine = JSON.parse(doc.snapshotJson) as EngineMatchState;
    for (const player of [engine.player1, engine.player2]) {
      const seen = Number(doc.lastSeen?.[player.userId] ?? 0);
      player.connected = player.isAI || seen === 0 || Date.now() - seen < PRESENCE_TIMEOUT_MS;
    }
    return { engine, rewardsProcessed: doc.rewardsProcessed };
  }

  /**
   * Load the match, play everything that is due, apply `change`, and save.
   * If another request saved first, start again from the newer match.
   * `change` returns null when it has nothing to do.
   */
  private async update(
    matchId: string,
    change: (match: EngineMatchState, now: number) => EngineMatchState | null
  ): Promise<EngineMatchState> {
    for (let attempt = 0; attempt < MAX_SAVE_ATTEMPTS; attempt++) {
      const { engine: before, rewardsProcessed } = await this.load(matchId);
      const now = Date.now();
      const advanced = await this.advance(before, now);

      let after = advanced;
      let rejection: unknown = null;
      try {
        after = change(advanced, now) ?? advanced;
      } catch (err) {
        // Moves that were already due still count, even if this request is refused.
        rejection = err;
      }

      if (after !== before) {
        if (!(await this.saveIfUnchanged(before, after))) continue;
        await this.saveRounds(after, after.roundHistory.slice(before.roundHistory.length));
        this.broadcast(after, after.roundHistory.slice(before.roundHistory.length));
      }
      if (after.state === 'MATCH_COMPLETED') {
        this.clearWake(matchId);
        if (!rewardsProcessed) await this.finalizeCompletedMatch(after);
      } else {
        this.scheduleWake(after);
      }
      if (rejection) {
        if (rejection instanceof AppError) throw rejection;
        throw new AppError(400, 'GAME_ACTION_REJECTED', (rejection as Error).message);
      }
      return after;
    }
    throw new AppError(409, 'MATCH_BUSY', 'The match is busy. Try again.');
  }

  /** Play every bot move, expired turn and final whistle that should have happened by `now`. */
  private async advance(match: EngineMatchState, now: number): Promise<EngineMatchState> {
    let current = match;
    for (;;) {
      const due = nextAutomaticActionAt(current);
      if (due === null || due > now) return current;
      if (current.matchDeadlineAt > 0 && current.matchDeadlineAt <= due) {
        return expireMatchByDuration(current, due);
      }
      if (isBotTurn(current)) {
        const bot =
          current.activePlayerId === current.player1.userId ? current.player1 : current.player2;
        const difficulty = current.aiDifficulty ?? 'MEDIUM';
        const stat = chooseAIAttribute({
          difficulty,
          aiCard: bot.deck[0],
          eligiblePool:
            difficulty === 'EASY' ? [] : await getEligibleCardPool({ format: current.rules.format }),
          revealedCardIds: current.revealedCardIds,
          aiRemainingDeck: bot.deck,
          blockedStat: getBlockedStat(current),
        });
        current = selectAttribute(current, { actorId: bot.userId, stat, now: due }).match;
      } else {
        current = handleTurnTimeout(current, due).match;
      }
    }
  }

  private scheduleWake(match: EngineMatchState) {
    this.clearWake(match.matchId);
    const due = nextAutomaticActionAt(match);
    if (due === null) return;
    const timer = setTimeout(
      () => {
        this.wakeTimers.delete(match.matchId);
        void this.update(match.matchId, () => null).catch((err) =>
          logger.error({ err, matchId: match.matchId }, 'Could not advance the match')
        );
      },
      Math.max(0, due - Date.now()) + 20
    );
    timer.unref();
    this.wakeTimers.set(match.matchId, timer);
  }

  private clearWake(matchId: string) {
    const timer = this.wakeTimers.get(matchId);
    if (timer) clearTimeout(timer);
    this.wakeTimers.delete(matchId);
  }

  private async markSeen(matchId: string, userId: string, force = false) {
    const field = `lastSeen.${userId}`;
    const now = Date.now();
    const filter: Record<string, unknown> = { matchId };
    if (!force) filter.$or = [{ [field]: { $exists: false } }, { [field]: { $lt: now - PRESENCE_WRITE_MS } }];
    await MatchModel.updateOne(filter, { $set: { [field]: now } });
  }

  private toClientState(match: EngineMatchState, viewerUserId: string) {
    const topCard =
      match.player1.userId === viewerUserId ? match.player1.deck[0] : match.player2.deck[0];
    const hint =
      match.mode === 'TUTORIAL' &&
      topCard &&
      match.activePlayerId === viewerUserId &&
      match.state === 'WAITING_FOR_SELECTION'
        ? generateTutorialHint(topCard, match.roundNumber)
        : undefined;
    return sanitizeMatchStateForPlayer(match, viewerUserId, hint);
  }

  private async createSavedMatch(engine: EngineMatchState) {
    await MatchModel.create({ matchId: engine.matchId, ...this.snapshotFields(engine) });
    this.scheduleWake(engine);
  }

  private async saveIfUnchanged(before: EngineMatchState, after: EngineMatchState): Promise<boolean> {
    // Matches saved by an older version have no stateVersion field yet.
    const result = await MatchModel.updateOne(
      { matchId: before.matchId, stateVersion: { $in: [before.stateVersion, null] } },
      { $set: this.snapshotFields(after) }
    );
    return result.matchedCount === 1;
  }

  private snapshotFields(engine: EngineMatchState) {
    return {
      mode: engine.mode,
      state: engine.state,
      rules: engine.rules,
      participants: [
        {
          userId: engine.player1.userId,
          username: engine.player1.username,
          isAI: engine.player1.isAI,
          isGuest: engine.player1.isGuest,
          initialRating: engine.player1.rating,
          finalCardCount: engine.player1.deck.length,
          roundsWon: engine.player1.roundsWon,
        },
        {
          userId: engine.player2.userId,
          username: engine.player2.username,
          isAI: engine.player2.isAI,
          isGuest: engine.player2.isGuest,
          initialRating: engine.player2.rating,
          finalCardCount: engine.player2.deck.length,
          roundsWon: engine.player2.roundsWon,
        },
      ],
      winnerId: engine.winnerId,
      endReason: engine.endReason,
      totalRounds: engine.roundHistory.length,
      startedAt: new Date(engine.startedAt),
      endedAt: engine.endedAt ? new Date(engine.endedAt) : null,
      snapshotJson: JSON.stringify(engine),
      stateVersion: engine.stateVersion,
    };
  }

  private async saveRounds(engine: EngineMatchState, rounds: RoundResolutionDTO[]) {
    for (const round of rounds) await this.saveRound(engine, round);
  }

  private async saveRound(engine: EngineMatchState, roundResult: RoundResolutionDTO) {
    await MatchRoundModel.updateOne(
      { roundId: roundResult.roundId },
      {
        $setOnInsert: {
          matchId: engine.matchId,
          roundId: roundResult.roundId,
          roundNumber: roundResult.roundNumber,
          activePlayerId: roundResult.activePlayerId,
          selectedStat: roundResult.selectedStat,
          direction: roundResult.direction,
          player1Card: roundResult.player1Card,
          player2Card: roundResult.player2Card,
          player1Value: roundResult.player1Value,
          player2Value: roundResult.player2Value,
          outcome: roundResult.outcome,
          winnerId: roundResult.winnerId,
          prizePileCountAfter: roundResult.prizePileCountAfter,
          cardsTransferred: roundResult.cardsTransferred,
        },
      },
      { upsert: true }
    );
  }

  private async finalizeCompletedMatch(engine: EngineMatchState) {
    // Claim the rewards in one step, so two requests finishing together cannot both pay out.
    const doc = await MatchModel.findOneAndUpdate(
      { matchId: engine.matchId, rewardsProcessed: { $ne: true } },
      { $set: { rewardsProcessed: true } },
      { new: true }
    );
    if (!doc) return;

    // 1. Update Ratings using Card-Rarity-Weighted Algorithm ONLY for RANKED non-guest matches
    if (
      engine.mode === 'RANKED' &&
      !doc.ratingProcessed &&
      !engine.player1.isGuest &&
      !engine.player2.isGuest
    ) {
      doc.ratingProcessed = true;
      const isDraw = engine.winnerId === null;
      const p1Won = engine.winnerId === engine.player1.userId;
      const p1CardsLeft = engine.player1.wonCards.length + engine.player1.deck.length;
      const p2CardsLeft = engine.player2.wonCards.length + engine.player2.deck.length;

      const { winnerDelta, loserDelta } = calculateCardDiffRankDelta(
        p1Won ? p1CardsLeft : p2CardsLeft,
        p1Won ? p2CardsLeft : p1CardsLeft,
        isDraw
      );

      const p1Delta = isDraw ? 0 : p1Won ? winnerDelta : loserDelta;
      const p2Delta = isDraw ? 0 : p1Won ? loserDelta : winnerDelta;
      const p1New = Math.max(0, engine.player1.rating + p1Delta);
      const p2New = Math.max(0, engine.player2.rating + p2Delta);

      const p1Score: 1 | 0.5 | 0 = isDraw ? 0.5 : p1Won ? 1 : 0;
      const p2Score: 1 | 0.5 | 0 = isDraw ? 0.5 : p1Won ? 0 : 1;

      if (!engine.player1.isAI) {
        await this.applyRatingUpdate(
          engine.player1.userId,
          engine.matchId,
          engine.player1.rating,
          p1New,
          p1New - engine.player1.rating,
          p1Score
        );
      }
      if (!engine.player2.isAI) {
        await this.applyRatingUpdate(
          engine.player2.userId,
          engine.matchId,
          engine.player2.rating,
          p2New,
          p2New - engine.player2.rating,
          p2Score
        );
      }

      if (doc.participants[0]) {
        doc.participants[0].finalRating = p1New;
        doc.participants[0].ratingDelta = p1New - engine.player1.rating;
      }
      if (doc.participants[1]) {
        doc.participants[1].finalRating = p2New;
        doc.participants[1].ratingDelta = p2New - engine.player2.rating;
      }
    }

    await doc.save();

    // 2. Award Royale Coins & XP to registered players
    for (const p of [engine.player1, engine.player2]) {
      if (p.isAI || p.isGuest) continue;
      const isWin = engine.winnerId === p.userId;
      const isDraw = engine.winnerId === null;

      let coins = 0;
      if (isDraw) coins = REWARD_CONFIG.DRAW_COINS;
      else if (engine.mode === 'RANKED')
        coins = isWin ? REWARD_CONFIG.RANKED_WIN_COINS : REWARD_CONFIG.RANKED_LOSS_COINS;
      else if (engine.mode === 'QUICK_PLAY' || engine.mode === 'PRIVATE')
        coins = isWin ? REWARD_CONFIG.QUICK_PLAY_WIN_COINS : REWARD_CONFIG.QUICK_PLAY_LOSS_COINS;
      else
        coins = isWin ? REWARD_CONFIG.PRACTICE_WIN_COINS : REWARD_CONFIG.PRACTICE_LOSS_COINS;

      const xpGain = isDraw
        ? REWARD_CONFIG.XP_PER_DRAW
        : isWin
        ? REWARD_CONFIG.XP_PER_WIN
        : REWARD_CONFIG.XP_PER_LOSS;

      const idemKey = `match_reward:${engine.matchId}:${p.userId}`;
      const existingTx = await WalletTransactionModel.findOne({ idempotencyKey: idemKey });
      if (!existingTx && coins > 0) {
        await WalletModel.updateOne(
          { userId: p.userId },
          { $inc: { balance: coins, lifetimeEarned: coins } },
          { upsert: true }
        );
        await WalletTransactionModel.create({
          userId: p.userId,
          amount: coins,
          type: 'REWARD',
          referenceId: engine.matchId,
          description: `${engine.mode} match ${isWin ? 'victory' : isDraw ? 'draw' : 'completion'} reward`,
          idempotencyKey: idemKey,
        });
      }

      // Update XP & Level using exact milestone thresholds
      const user = await UserModel.findById(p.userId);
      if (user) {
        user.xp += xpGain;
        user.level = getLevelProgressFromXp(user.xp).level;
        await user.save();
      }

      // Update non-ranked total match stats
      if (engine.mode !== 'RANKED') {
        await RatingModel.updateOne(
          { userId: p.userId },
          {
            $inc: {
              totalMatches: 1,
              totalWins: isWin ? 1 : 0,
            },
          }
        );
      }
    }
  }

  private async applyRatingUpdate(
    userId: string,
    matchId: string,
    ratingBefore: number,
    ratingAfter: number,
    delta: number,
    score: 1 | 0.5 | 0
  ) {
    const outcome = score === 1 ? 'WIN' : score === 0.5 ? 'DRAW' : 'LOSS';
    await RatingHistoryModel.updateOne(
      { userId, matchId },
      {
        $setOnInsert: {
          userId,
          matchId,
          ratingBefore,
          ratingAfter,
          delta,
          outcome,
        },
      },
      { upsert: true }
    );

    const ratingDoc = await RatingModel.findOne({ userId });
    if (ratingDoc) {
      ratingDoc.currentRating = ratingAfter;
      ratingDoc.highestRating = Math.max(ratingDoc.highestRating, ratingAfter);
      ratingDoc.rankedMatches += 1;
      ratingDoc.totalMatches += 1;
      if (score === 1) {
        ratingDoc.wins += 1;
        ratingDoc.totalWins += 1;
        ratingDoc.currentStreak += 1;
        ratingDoc.bestStreak = Math.max(ratingDoc.bestStreak, ratingDoc.currentStreak);
      } else if (score === 0) {
        ratingDoc.losses += 1;
        ratingDoc.currentStreak = 0;
      } else {
        ratingDoc.draws += 1;
      }
      await ratingDoc.save();
    }
  }

  private broadcast(match: EngineMatchState, rounds: RoundResolutionDTO[]) {
    for (const round of rounds) {
      this.io?.to(`match:${match.matchId}`).emit('match:round-result', round);
    }
    this.broadcastMatchState(match);
  }

  private broadcastMatchState(match: EngineMatchState) {
    if (!this.io) return;
    for (const p of [match.player1, match.player2]) {
      if (p.isAI) continue;
      this.io.to(`user:${p.userId}`).emit('match:state', this.toClientState(match, p.userId));
    }
  }
}

export const matchService = new MatchService();
