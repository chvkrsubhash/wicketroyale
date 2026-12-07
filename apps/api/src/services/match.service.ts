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
  chooseAIAttribute,
  createMatch,
  expireMatchByDuration,
  forfeitByDisconnect,
  generateTutorialHint,
  getBlockedStat,
  handleTurnTimeout,
  sanitizeMatchStateForPlayer,
  selectAttribute,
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

interface ActiveMatchEntry {
  engine: EngineMatchState;
  aiDifficulty?: AIDifficulty;
  eligiblePool: CricketCardDTO[];
  turnTimer?: NodeJS.Timeout;
  matchDurationTimer?: NodeJS.Timeout;
  disconnectTimers: Map<string, NodeJS.Timeout>;
  resolvingLock: boolean;
}

class MatchService {
  private activeMatches = new Map<string, ActiveMatchEntry>();
  private io: SocketIOServer | null = null;

  attachSocketServer(io: SocketIOServer) {
    this.io = io;
  }

  getActiveMatchCount(): number {
    return this.activeMatches.size;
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

    const entry: ActiveMatchEntry = {
      engine,
      aiDifficulty: params.difficulty,
      eligiblePool: pool,
      disconnectTimers: new Map(),
      resolvingLock: false,
    };
    this.activeMatches.set(matchId, entry);

    await this.persistMatchSnapshot(engine);
    if (engine.tossCompleted) {
      this.scheduleTurnTimer(matchId);
      this.scheduleMatchDurationTimer(matchId);
      if (engine.activePlayerId.startsWith('AI_')) {
        setTimeout(() => void this.executeAITurn(matchId), 1200);
      }
    }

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

    this.activeMatches.set(matchId, {
      engine,
      aiDifficulty: difficulty,
      eligiblePool: pool,
      disconnectTimers: new Map(),
      resolvingLock: false,
    });

    await this.persistMatchSnapshot(engine);
    if (engine.tossCompleted) {
      this.scheduleTurnTimer(matchId);
      this.scheduleMatchDurationTimer(matchId);
    }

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

    this.activeMatches.set(matchId, {
      engine,
      eligiblePool: pool,
      disconnectTimers: new Map(),
      resolvingLock: false,
    });

    await this.persistMatchSnapshot(engine);
    if (engine.tossCompleted) {
      this.scheduleTurnTimer(matchId);
      this.scheduleMatchDurationTimer(matchId);
    }
    this.broadcastMatchState(matchId);
    return matchId;
  }

  async performPreMatchToss(
    matchId: string,
    userId: string,
    call: 'HEADS' | 'TAILS'
  ) {
    const entry = this.activeMatches.get(matchId);
    if (!entry) {
      throw new AppError(404, 'MATCH_NOT_FOUND', 'Active match not found');
    }
    const engine = entry.engine;
    if (engine.tossCompleted || engine.roundHistory.length > 0) {
      return this.getSanitizedState(matchId, userId);
    }

    const isP1 = userId === engine.player1.userId;
    const isP2 = userId === engine.player2.userId;
    if (!isP1 && !isP2) {
      throw new AppError(403, 'FORBIDDEN', 'Not a participant in this match');
    }

    const coin: 'HEADS' | 'TAILS' = crypto.randomInt(0, 2) === 0 ? 'HEADS' : 'TAILS';
    const callerWon = coin === call;
    const winner = callerWon
      ? isP1
        ? engine.player1
        : engine.player2
      : isP1
      ? engine.player2
      : engine.player1;

    const now = Date.now();
    const timerMs =
      engine.rules.turnTimerSeconds > 0 ? engine.rules.turnTimerSeconds * 1000 : 0;

    engine.tossSide = coin;
    engine.tossWinnerId = winner.userId;
    engine.tossWinnerName = winner.username;
    engine.tossCompleted = true;
    engine.activePlayerId = winner.userId;
    engine.startedAt = now;
    engine.matchDeadlineAt =
      engine.rules.maxDurationSeconds > 0
        ? now + engine.rules.maxDurationSeconds * 1000
        : 0;
    engine.turnStartedAt = now;
    engine.turnDeadlineAt = timerMs > 0 ? now + timerMs : 0;
    engine.recentLogs = [
      `Coin Toss (${coin}): ${winner.username} won the toss and gets the first try!`,
      ...engine.recentLogs.filter((l) => !l.startsWith('Coin Toss')),
    ].slice(0, 20);

    await this.persistMatchSnapshot(engine);
    this.scheduleTurnTimer(matchId);
    this.scheduleMatchDurationTimer(matchId);
    this.broadcastMatchState(matchId);

    if (winner.isAI) {
      setTimeout(() => void this.executeAITurn(matchId), 1400);
    }

    return this.getSanitizedState(matchId, userId);
  }

  async getSanitizedState(matchId: string, viewerUserId: string) {
    let entry = this.activeMatches.get(matchId);
    if (!entry) {
      // Recover from DB snapshot if server restarted
      const doc = await MatchModel.findOne({ matchId }).lean();
      if (!doc || !doc.snapshotJson) {
        throw new AppError(404, 'MATCH_NOT_FOUND', 'Match not found');
      }
      const recovered = JSON.parse(doc.snapshotJson) as EngineMatchState;
      entry = {
        engine: recovered,
        eligiblePool: [],
        disconnectTimers: new Map(),
        resolvingLock: false,
      };
      if (recovered.state !== 'MATCH_COMPLETED' && recovered.state !== 'MATCH_CANCELLED') {
        this.activeMatches.set(matchId, entry);
      }
    }

    const topCard =
      entry.engine.player1.userId === viewerUserId
        ? entry.engine.player1.deck[0]
        : entry.engine.player2.deck[0];

    const hint =
      entry.engine.mode === 'TUTORIAL' &&
      topCard &&
      entry.engine.activePlayerId === viewerUserId &&
      entry.engine.state === 'WAITING_FOR_SELECTION'
        ? generateTutorialHint(topCard, entry.engine.roundNumber)
        : undefined;

    return sanitizeMatchStateForPlayer(entry.engine, viewerUserId, hint);
  }

  async submitAttributeSelection(params: {
    matchId: string;
    actorId: string;
    stat: StatKey;
    roundId?: string;
  }) {
    const entry = this.activeMatches.get(params.matchId);
    if (!entry) {
      throw new AppError(404, 'MATCH_NOT_FOUND', 'Active match not found');
    }
    if (entry.resolvingLock) {
      throw new AppError(409, 'ROUND_IN_PROGRESS', 'Round is already being resolved');
    }

    entry.resolvingLock = true;
    try {
      const { match: updated, roundResult } = selectAttribute(entry.engine, {
        actorId: params.actorId,
        stat: params.stat,
        roundId: params.roundId,
      });

      entry.engine = updated;
      if (entry.turnTimer) {
        clearTimeout(entry.turnTimer);
      }

      await this.persistRoundAndMatch(updated, roundResult);

      if (updated.state === 'MATCH_COMPLETED') {
        await this.finalizeCompletedMatch(updated);
      } else {
        this.scheduleTurnTimer(params.matchId);
        if (updated.activePlayerId.startsWith('AI_')) {
          setTimeout(() => void this.executeAITurn(params.matchId), 1100);
        }
      }

      this.broadcastRoundEvents(params.matchId, roundResult);
      return this.getSanitizedState(params.matchId, params.actorId);
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(400, 'GAME_ACTION_REJECTED', (err as Error).message);
    } finally {
      entry.resolvingLock = false;
    }
  }

  async surrender(matchId: string, userId: string) {
    const entry = this.activeMatches.get(matchId);
    if (!entry) {
      throw new AppError(404, 'MATCH_NOT_FOUND', 'Active match not found');
    }
    if (entry.turnTimer) clearTimeout(entry.turnTimer);
    if (entry.matchDurationTimer) clearTimeout(entry.matchDurationTimer);

    const updated = surrenderMatch(entry.engine, userId);
    entry.engine = updated;
    await this.persistMatchSnapshot(updated);
    await this.finalizeCompletedMatch(updated);
    this.broadcastMatchState(matchId);
    return this.getSanitizedState(matchId, userId);
  }

  handlePlayerDisconnect(matchId: string, userId: string) {
    const entry = this.activeMatches.get(matchId);
    if (!entry || entry.engine.state === 'MATCH_COMPLETED') return;

    if (entry.engine.player1.userId === userId) entry.engine.player1.connected = false;
    if (entry.engine.player2.userId === userId) entry.engine.player2.connected = false;

    this.io?.to(`match:${matchId}`).emit('match:opponent-disconnected', {
      userId,
      graceSeconds: entry.engine.rules.disconnectGraceSeconds,
    });

    const existingTimer = entry.disconnectTimers.get(userId);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(async () => {
      const current = this.activeMatches.get(matchId);
      if (!current || current.engine.state === 'MATCH_COMPLETED') return;
      const p =
        current.engine.player1.userId === userId
          ? current.engine.player1
          : current.engine.player2;
      if (!p.connected) {
        current.engine = forfeitByDisconnect(current.engine, userId);
        await this.persistMatchSnapshot(current.engine);
        await this.finalizeCompletedMatch(current.engine);
        this.broadcastMatchState(matchId);
      }
    }, entry.engine.rules.disconnectGraceSeconds * 1000);

    entry.disconnectTimers.set(userId, timer);
  }

  handlePlayerReconnect(matchId: string, userId: string) {
    const entry = this.activeMatches.get(matchId);
    if (!entry) return;
    if (entry.engine.player1.userId === userId) entry.engine.player1.connected = true;
    if (entry.engine.player2.userId === userId) entry.engine.player2.connected = true;

    const timer = entry.disconnectTimers.get(userId);
    if (timer) {
      clearTimeout(timer);
      entry.disconnectTimers.delete(userId);
    }

    this.io?.to(`match:${matchId}`).emit('match:opponent-reconnected', { userId });
    this.broadcastMatchState(matchId);
  }

  private scheduleMatchDurationTimer(matchId: string) {
    const entry = this.activeMatches.get(matchId);
    if (!entry || entry.engine.state === 'MATCH_COMPLETED') return;
    if (entry.engine.rules.maxDurationSeconds <= 0) return;

    if (entry.matchDurationTimer) clearTimeout(entry.matchDurationTimer);

    entry.matchDurationTimer = setTimeout(async () => {
      const current = this.activeMatches.get(matchId);
      if (!current || current.engine.state === 'MATCH_COMPLETED') return;
      if (current.turnTimer) clearTimeout(current.turnTimer);
      current.engine = expireMatchByDuration(current.engine);
      await this.persistMatchSnapshot(current.engine);
      await this.finalizeCompletedMatch(current.engine);
      this.broadcastMatchState(matchId);
    }, entry.engine.rules.maxDurationSeconds * 1000);
  }

  private scheduleTurnTimer(matchId: string) {
    const entry = this.activeMatches.get(matchId);
    if (!entry || entry.engine.state === 'MATCH_COMPLETED') return;
    if (entry.engine.rules.turnTimerSeconds <= 0) return;

    if (entry.turnTimer) clearTimeout(entry.turnTimer);
    if (entry.matchDurationTimer) clearTimeout(entry.matchDurationTimer);

    entry.turnTimer = setTimeout(async () => {
      const current = this.activeMatches.get(matchId);
      if (!current || current.engine.state !== 'WAITING_FOR_SELECTION') return;
      if (current.resolvingLock) return;

      current.resolvingLock = true;
      try {
        const { match: updated, roundResult } = handleTurnTimeout(current.engine);
        current.engine = updated;
        await this.persistRoundAndMatch(updated, roundResult);
        if (updated.state === 'MATCH_COMPLETED') {
          await this.finalizeCompletedMatch(updated);
        } else {
          this.scheduleTurnTimer(matchId);
          if (updated.activePlayerId.startsWith('AI_')) {
            setTimeout(() => void this.executeAITurn(matchId), 1100);
          }
        }
        this.broadcastRoundEvents(matchId, roundResult);
      } catch (err) {
        logger.error({ err, matchId }, 'Error handling turn timeout');
      } finally {
        current.resolvingLock = false;
      }
    }, entry.engine.rules.turnTimerSeconds * 1000);
  }

  private async executeAITurn(matchId: string) {
    const entry = this.activeMatches.get(matchId);
    if (!entry || entry.engine.state !== 'WAITING_FOR_SELECTION') return;
    if (!entry.engine.activePlayerId.startsWith('AI_')) return;

    const aiCard = entry.engine.player2.deck[0];
    if (!aiCard) return;

    const stat = chooseAIAttribute({
      difficulty: entry.aiDifficulty ?? 'MEDIUM',
      aiCard,
      eligiblePool: entry.eligiblePool,
      revealedCardIds: entry.engine.revealedCardIds,
      aiRemainingDeck: entry.engine.player2.deck,
      blockedStat: getBlockedStat(entry.engine),
    });

    await this.submitAttributeSelection({
      matchId,
      actorId: entry.engine.activePlayerId,
      stat,
      roundId: entry.engine.currentRoundId,
    });
  }

  private async persistMatchSnapshot(engine: EngineMatchState) {
    await MatchModel.updateOne(
      { matchId: engine.matchId },
      {
        $set: {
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
        },
      },
      { upsert: true }
    );
  }

  private async persistRoundAndMatch(
    engine: EngineMatchState,
    roundResult: RoundResolutionDTO
  ) {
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
    await this.persistMatchSnapshot(engine);
  }

  private async finalizeCompletedMatch(engine: EngineMatchState) {
    const doc = await MatchModel.findOne({ matchId: engine.matchId });
    if (!doc || doc.rewardsProcessed) return;

    doc.rewardsProcessed = true;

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

  private broadcastRoundEvents(matchId: string, roundResult: RoundResolutionDTO) {
    if (!this.io) return;
    this.io.to(`match:${matchId}`).emit('match:round-result', roundResult);
    this.broadcastMatchState(matchId);
  }

  private broadcastMatchState(matchId: string) {
    const entry = this.activeMatches.get(matchId);
    if (!entry || !this.io) return;

    for (const p of [entry.engine.player1, entry.engine.player2]) {
      if (p.isAI) continue;
      const sanitized = sanitizeMatchStateForPlayer(entry.engine, p.userId);
      this.io.to(`user:${p.userId}`).emit('match:state', sanitized);
    }
  }
}

export const matchService = new MatchService();

