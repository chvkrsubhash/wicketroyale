import crypto from 'node:crypto';
import { Router } from 'express';
import { getMilestoneForLevel, getRankTierForRating, REWARD_CONFIG } from '@wicket-royale/game-config';
import { createDeckSchema } from '@wicket-royale/validation';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { CardModel, CricketPlayerModel, type ICard, type ICricketPlayer } from '../models/Cricket.js';
import {
  CardPackModel,
  DeckModel,
  PackOpeningModel,
  UserCollectionModel,
  WalletModel,
  WalletTransactionModel,
} from '../models/Economy.js';
import { MatchModel, RatingHistoryModel, RatingModel, RoomModel } from '../models/Gameplay.js';
import {
  AchievementModel,
  AnnouncementModel,
  AuditLogModel,
  BlockedUserModel,
  FriendRequestModel,
  FriendshipModel,
  GameConfigurationModel,
  NotificationModel,
  ReportModel,
  TournamentModel,
  UserAchievementModel,
} from '../models/SocialAndOps.js';
import { UserModel } from '../models/User.js';
import { mapCardDocToDTO } from '../services/card.service.js';
import { matchService } from '../services/match.service.js';
import { AppError, asyncHandler, ok } from '../utils/response.js';

export const progressionRouter = Router();

// --- PLAYER DASHBOARD ---
progressionRouter.get(
  '/users/me/dashboard',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) {
      return ok(res, {
        isGuest: true,
        username: req.user!.username,
        level: 1,
        xp: 0,
        claimedLevelRewards: [],
        coins: 0,
        rating: 0,
        rankTier: getRankTierForRating(0).name,
        totalMatches: 0,
        wins: 0,
        losses: 0,
        winRate: 0,
        currentStreak: 0,
        bestStreak: 0,
        collectionOwned: 0,
        collectionTotal: await CardModel.countDocuments({ published: true, archived: false }),
        recentMatches: [],
        activeMatch: null,
      });
    }

    const userId = req.user!.userId;
    const [user, wallet, rating, ownedCount, totalCards, recentMatches, activeMatch] =
      await Promise.all([
        UserModel.findById(userId).select('-passwordHash').lean(),
        WalletModel.findOne({ userId }).lean(),
        RatingModel.findOne({ userId }).lean(),
        UserCollectionModel.countDocuments({ userId }),
        CardModel.countDocuments({ published: true, archived: false }),
        MatchModel.find({ 'participants.userId': userId, state: 'MATCH_COMPLETED' })
          .select('-snapshotJson')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
        MatchModel.findOne({
          'participants.userId': userId,
          state: { $nin: ['MATCH_COMPLETED', 'MATCH_CANCELLED'] },
        })
          .select('-snapshotJson')
          .sort({ createdAt: -1 })
          .lean(),
      ]);

    const currentRating = rating?.currentRating ?? 0;
    const totalMatches = rating?.totalMatches ?? 0;
    const totalWins = rating?.totalWins ?? 0;
    const winRate = totalMatches > 0 ? Number(((totalWins / totalMatches) * 100).toFixed(1)) : 0;

    ok(res, {
      isGuest: false,
      username: user?.username ?? req.user!.username,
      level: user?.level ?? 1,
      xp: user?.xp ?? 0,
      claimedLevelRewards: user?.claimedLevelRewards ?? [],
      coins: wallet?.balance ?? 0,
      rating: currentRating,
      rankTier: getRankTierForRating(currentRating).name,
      totalMatches,
      wins: totalWins,
      losses: Math.max(0, totalMatches - totalWins),
      winRate,
      currentStreak: rating?.currentStreak ?? 0,
      bestStreak: rating?.bestStreak ?? 0,
      collectionOwned: ownedCount,
      collectionTotal: totalCards,
      recentMatches,
      activeMatch,
    });
  })
);

// --- LEADERBOARD & RATINGS ---
progressionRouter.get(
  '/leaderboard',
  asyncHandler(async (req, res) => {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));
    const rows = await RatingModel.find()
      .sort({ currentRating: -1 })
      .limit(limit)
      .lean();

    const formatted = rows.map((r, idx) => ({
      rank: idx + 1,
      username: r.username,
      countryCode: r.countryCode,
      rating: r.currentRating,
      tier: getRankTierForRating(r.currentRating).name,
      rankedMatches: r.rankedMatches,
      wins: r.wins,
      winRate:
        r.rankedMatches > 0
          ? Number(((r.wins / r.rankedMatches) * 100).toFixed(1))
          : 0,
    }));
    ok(res, formatted);
  })
);

progressionRouter.get(
  '/ratings/me/history',
  requireAuth,
  asyncHandler(async (req, res) => {
    const history = await RatingHistoryModel.find({ userId: req.user!.userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    ok(res, history);
  })
);

// --- COLLECTION & DECK BUILDER ---
progressionRouter.get(
  '/collection',
  requireAuth,
  asyncHandler(async (req, res) => {
    const allCards = await CardModel.find({ published: true, archived: false })
      .populate<{ playerId: ICricketPlayer }>('playerId')
      .sort({ overallRating: -1 })
      .lean();

    const ownedDocs = req.user!.isGuest
      ? []
      : await UserCollectionModel.find({ userId: req.user!.userId }).lean();
    const ownedMap = new Map(ownedDocs.map((o) => [o.cardId.toString(), o]));

    const items = allCards
      .filter((c) => c.playerId && !c.playerId.archived)
      .map((c) => {
        const dto = mapCardDocToDTO(c as unknown as ICard & { playerId: ICricketPlayer });
        const owned = ownedMap.get(dto.id);
        return {
          ...dto,
          owned: Boolean(owned),
          quantity: owned?.quantity ?? 0,
          favourite: owned?.favourite ?? false,
        };
      });

    ok(res, items, 'Collection retrieved', {
      ownedCount: ownedDocs.length,
      totalCount: items.length,
    });
  })
);

progressionRouter.post(
  '/collection/:cardId/favourite',
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await UserCollectionModel.findOneAndUpdate(
      { userId: req.user!.userId, cardId: req.params.cardId },
      { $set: { favourite: true } },
      { new: true }
    );
    if (!item) throw new AppError(404, 'NOT_OWNED', 'You do not own this card');
    ok(res, item);
  })
);

progressionRouter.delete(
  '/collection/:cardId/favourite',
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await UserCollectionModel.findOneAndUpdate(
      { userId: req.user!.userId, cardId: req.params.cardId },
      { $set: { favourite: false } },
      { new: true }
    );
    if (!item) throw new AppError(404, 'NOT_OWNED', 'You do not own this card');
    ok(res, item);
  })
);

progressionRouter.get(
  '/decks',
  requireAuth,
  asyncHandler(async (req, res) => {
    const decks = await DeckModel.find({ userId: req.user!.userId }).sort({ updatedAt: -1 }).lean();
    ok(res, decks);
  })
);

progressionRouter.post(
  '/decks',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) throw new AppError(403, 'GUEST_FORBIDDEN', 'Sign in to build decks');
    const parsed = createDeckSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid deck', parsed.error.issues);
    }

    const uniqueIds = Array.from(new Set(parsed.data.cardIds));
    const ownedCount = await UserCollectionModel.countDocuments({
      userId: req.user!.userId,
      cardId: { $in: uniqueIds },
    });
    if (ownedCount < uniqueIds.length) {
      throw new AppError(400, 'UNOWNED_CARDS', 'All deck cards must be owned in your collection');
    }

    const deck = await DeckModel.create({
      userId: req.user!.userId,
      name: parsed.data.name,
      format: parsed.data.format,
      cardIds: uniqueIds,
    });
    ok(res, deck, 'Deck saved', undefined, 201);
  })
);

progressionRouter.delete(
  '/decks/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const deleted = await DeckModel.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) throw new AppError(404, 'DECK_NOT_FOUND', 'Deck not found');
    ok(res, {}, 'Deck deleted');
  })
);

// --- WALLET & CARD PACKS ---
progressionRouter.get(
  '/wallet',
  requireAuth,
  asyncHandler(async (req, res) => {
    const wallet = await WalletModel.findOne({ userId: req.user!.userId }).lean();
    const transactions = await WalletTransactionModel.find({ userId: req.user!.userId })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();
    ok(res, { balance: wallet?.balance ?? 0, lifetimeEarned: wallet?.lifetimeEarned ?? 0, transactions });
  })
);

progressionRouter.post(
  '/rewards/daily-claim',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) throw new AppError(403, 'GUEST_FORBIDDEN', 'Register to claim daily rewards');
    const today = new Date().toISOString().slice(0, 10);
    const idemKey = `daily_login:${req.user!.userId}:${today}`;

    const existing = await WalletTransactionModel.findOne({ idempotencyKey: idemKey });
    if (existing) {
      throw new AppError(409, 'ALREADY_CLAIMED', 'Daily login reward already claimed today');
    }

    const amount = REWARD_CONFIG.DAILY_LOGIN_COINS;
    const wallet = await WalletModel.findOneAndUpdate(
      { userId: req.user!.userId },
      { $inc: { balance: amount, lifetimeEarned: amount } },
      { new: true, upsert: true }
    );
    await WalletTransactionModel.create({
      userId: req.user!.userId,
      amount,
      type: 'REWARD',
      referenceId: today,
      description: 'Daily Login Reward',
      idempotencyKey: idemKey,
    });

    ok(res, { coinsAwarded: amount, balance: wallet.balance }, 'Daily reward claimed!');
  })
);

progressionRouter.post(
  '/rewards/level/:level/claim',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) {
      throw new AppError(403, 'GUEST_FORBIDDEN', 'Register to claim level rewards');
    }
    const level = Number(req.params.level);
    if (!Number.isInteger(level) || level < 2) {
      throw new AppError(400, 'INVALID_LEVEL', 'Level must be an integer >= 2');
    }

    const user = await UserModel.findById(req.user!.userId);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    if (user.level < level) {
      throw new AppError(400, 'LEVEL_NOT_REACHED', `Reach Level ${level} to unlock this reward`);
    }
    if (user.claimedLevelRewards.includes(level)) {
      throw new AppError(409, 'ALREADY_CLAIMED', `Level ${level} reward already claimed`);
    }

    const milestone = getMilestoneForLevel(level);
    const idemKey = `level_reward:${user._id.toString()}:${level}`;

    const wallet = await WalletModel.findOneAndUpdate(
      { userId: user._id },
      { $inc: { balance: milestone.rewardCoins, lifetimeEarned: milestone.rewardCoins } },
      { new: true, upsert: true }
    );
    await WalletTransactionModel.create({
      userId: user._id,
      amount: milestone.rewardCoins,
      type: 'REWARD',
      referenceId: `LEVEL_${level}`,
      description: `Level ${level} Milestone Reward`,
      idempotencyKey: idemKey,
    });

    const cardsAwarded = [];
    if (milestone.rewardCardRarity) {
      const pool = await CardModel.find({
        published: true,
        archived: false,
        rarity: milestone.rewardCardRarity,
      })
        .populate<{ playerId: ICricketPlayer }>('playerId')
        .lean();
      const eligible = pool.filter(
        (c) =>
          c.playerId &&
          !c.playerId.archived &&
          c.playerId.countryCode !== 'PAK' &&
          c.playerId.countryCode !== 'BAN'
      );
      if (eligible.length > 0) {
        const picked = eligible[crypto.randomInt(0, eligible.length)];
        await UserCollectionModel.updateOne(
          { userId: user._id, cardId: picked._id },
          { $inc: { quantity: 1 }, $setOnInsert: { favourite: false, acquiredAt: new Date() } },
          { upsert: true }
        );
        cardsAwarded.push(
          mapCardDocToDTO(picked as unknown as ICard & { playerId: ICricketPlayer })
        );
      }
    } else if (milestone.rewardPackSlug) {
      const pool = await CardModel.find({ published: true, archived: false })
        .populate<{ playerId: ICricketPlayer }>('playerId')
        .lean();
      const eligible = pool.filter(
        (c) =>
          c.playerId &&
          !c.playerId.archived &&
          c.playerId.countryCode !== 'PAK' &&
          c.playerId.countryCode !== 'BAN'
      );
      for (let i = 0; i < 5 && eligible.length > 0; i++) {
        const picked = eligible[crypto.randomInt(0, eligible.length)];
        await UserCollectionModel.updateOne(
          { userId: user._id, cardId: picked._id },
          { $inc: { quantity: 1 }, $setOnInsert: { favourite: false, acquiredAt: new Date() } },
          { upsert: true }
        );
        cardsAwarded.push(
          mapCardDocToDTO(picked as unknown as ICard & { playerId: ICricketPlayer })
        );
      }
    }

    user.claimedLevelRewards.push(level);
    await user.save();

    ok(
      res,
      {
        level,
        coinsAwarded: milestone.rewardCoins,
        cardsAwarded,
        balance: wallet.balance,
        claimedLevelRewards: user.claimedLevelRewards,
      },
      `Level ${level} reward claimed!`
    );
  })
);

progressionRouter.get(
  '/packs',
  asyncHandler(async (_req, res) => {
    const packs = await CardPackModel.find({ active: true }).sort({ costCoins: 1 }).lean();
    ok(res, packs);
  })
);

progressionRouter.post(
  '/packs/:id/open',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) throw new AppError(403, 'GUEST_FORBIDDEN', 'Sign in to open card packs');

    const pack = await CardPackModel.findById(req.params.id);
    if (!pack || !pack.active) throw new AppError(404, 'PACK_NOT_FOUND', 'Card pack not found');

    const idempotencyKey =
      String(req.headers['x-idempotency-key'] ?? '') || crypto.randomUUID();
    const existingOpen = await PackOpeningModel.findOne({ idempotencyKey });
    if (existingOpen) {
      throw new AppError(409, 'DUPLICATE_REQUEST', 'Pack opening already processed');
    }

    const wallet = await WalletModel.findOneAndUpdate(
      { userId: req.user!.userId, balance: { $gte: pack.costCoins } },
      { $inc: { balance: -pack.costCoins } },
      { new: true }
    );
    if (!wallet) {
      throw new AppError(400, 'INSUFFICIENT_COINS', 'Not enough Royale Coins to open this pack');
    }

    await WalletTransactionModel.create({
      userId: req.user!.userId,
      amount: -pack.costCoins,
      type: 'PACK_PURCHASE',
      referenceId: pack._id.toString(),
      description: `Opened ${pack.name}`,
      idempotencyKey: `pack_debit:${idempotencyKey}`,
    });

    // Server-side secure random card selection weighted by rarity probabilities
    const query: Record<string, unknown> = { published: true, archived: false };
    if (pack.filterFormat) query.format = pack.filterFormat;
    const pool = await CardModel.find(query)
      .populate<{ playerId: ICricketPlayer }>('playerId')
      .lean();

    const byRarity = {
      COMMON: pool.filter((c) => c.rarity === 'COMMON'),
      RARE: pool.filter((c) => c.rarity === 'RARE'),
      EPIC: pool.filter((c) => c.rarity === 'EPIC'),
      LEGENDARY: pool.filter((c) => c.rarity === 'LEGENDARY'),
      MYTHIC: pool.filter((c) => c.rarity === 'MYTHIC'),
    };

    const drawn = [];
    for (let i = 0; i < pack.cardsPerPack; i++) {
      const roll = crypto.randomInt(0, 100);
      let acc = 0;
      let chosenRarity: keyof typeof byRarity = 'COMMON';
      for (const r of ['MYTHIC', 'LEGENDARY', 'EPIC', 'RARE', 'COMMON'] as const) {
        acc += pack.probabilities[r] ?? 0;
        if (roll < acc) {
          chosenRarity = r;
          break;
        }
      }
      const bucket = byRarity[chosenRarity].length > 0 ? byRarity[chosenRarity] : pool;
      const picked = bucket[crypto.randomInt(0, bucket.length)];
      drawn.push(picked);

      await UserCollectionModel.updateOne(
        { userId: req.user!.userId, cardId: picked._id },
        { $inc: { quantity: 1 }, $setOnInsert: { favourite: false, acquiredAt: new Date() } },
        { upsert: true }
      );
    }

    await PackOpeningModel.create({
      userId: req.user!.userId,
      packId: pack._id,
      packName: pack.name,
      costCoins: pack.costCoins,
      cardIds: drawn.map((d) => d._id),
      idempotencyKey,
    });

    ok(res, {
      balance: wallet.balance,
      cards: drawn.map((c) => mapCardDocToDTO(c as unknown as ICard & { playerId: ICricketPlayer })),
    }, `Opened ${pack.name}!`);
  })
);

// --- ACHIEVEMENTS, NOTIFICATIONS, FRIENDS, TOURNAMENTS ---
progressionRouter.get(
  '/achievements',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [all, userProgress] = await Promise.all([
      AchievementModel.find().lean(),
      UserAchievementModel.find({ userId: req.user!.userId }).lean(),
    ]);
    const map = new Map(userProgress.map((u) => [u.achievementId.toString(), u]));
    ok(
      res,
      all.map((a) => ({
        ...a,
        progress: map.get(a._id.toString())?.progress ?? 0,
        completed: map.get(a._id.toString())?.completed ?? false,
        claimed: map.get(a._id.toString())?.claimed ?? false,
      }))
    );
  })
);

progressionRouter.get(
  '/notifications',
  requireAuth,
  asyncHandler(async (req, res) => {
    const list = await NotificationModel.find({ userId: req.user!.userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    ok(res, list);
  })
);

progressionRouter.post(
  '/notifications/read-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    await NotificationModel.updateMany(
      { userId: req.user!.userId, read: false },
      { $set: { read: true } }
    );
    ok(res, {}, 'All notifications marked read');
  })
);

progressionRouter.get(
  '/friends',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user!.userId;
    const [friendships, incoming] = await Promise.all([
      FriendshipModel.find({ $or: [{ userA: userId }, { userB: userId }] }).lean(),
      FriendRequestModel.find({ toUserId: userId, status: 'PENDING' })
        .populate('fromUserId', 'username countryCode level')
        .lean(),
    ]);

    const friendIds = friendships.map((f) =>
      f.userA.toString() === userId ? f.userB : f.userA
    );
    const friends = await UserModel.find({ _id: { $in: friendIds } })
      .select('username countryCode level lastLoginAt')
      .lean();

    ok(res, { friends, incomingRequests: incoming });
  })
);

progressionRouter.post(
  '/friends/request',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) throw new AppError(403, 'GUEST_FORBIDDEN', 'Sign in to add friends');
    const targetUsername = String(req.body?.username ?? '').trim();
    const target = await UserModel.findOne({ username: targetUsername, status: 'ACTIVE' });
    if (!target) throw new AppError(404, 'USER_NOT_FOUND', 'Player not found');
    if (target._id.toString() === req.user!.userId) {
      throw new AppError(400, 'SELF_REQUEST', 'Cannot send friend request to yourself');
    }

    const blocked = await BlockedUserModel.findOne({
      userId: target._id,
      blockedUserId: req.user!.userId,
    });
    if (blocked) throw new AppError(403, 'BLOCKED', 'Cannot send request to this player');

    const existing = await FriendRequestModel.findOne({
      fromUserId: req.user!.userId,
      toUserId: target._id,
      status: 'PENDING',
    });
    if (existing) return ok(res, existing, 'Friend request already sent');

    const fr = await FriendRequestModel.create({
      fromUserId: req.user!.userId,
      toUserId: target._id,
    });

    await NotificationModel.create({
      userId: target._id,
      category: 'FRIEND_REQUEST',
      title: 'New Friend Request',
      body: `${req.user!.username} wants to connect.`,
      link: '/friends',
    });

    ok(res, fr, 'Friend request sent', undefined, 201);
  })
);

progressionRouter.post(
  '/friends/accept',
  requireAuth,
  asyncHandler(async (req, res) => {
    const fr = await FriendRequestModel.findOne({
      _id: req.body?.requestId,
      toUserId: req.user!.userId,
      status: 'PENDING',
    });
    if (!fr) throw new AppError(404, 'REQUEST_NOT_FOUND', 'Friend request not found');
    fr.status = 'ACCEPTED';
    await fr.save();

    await FriendshipModel.updateOne(
      { userA: fr.fromUserId, userB: fr.toUserId },
      { $setOnInsert: { userA: fr.fromUserId, userB: fr.toUserId } },
      { upsert: true }
    );
    ok(res, {}, 'Friend request accepted');
  })
);

progressionRouter.post(
  '/users/:id/report',
  requireAuth,
  asyncHandler(async (req, res) => {
    const report = await ReportModel.create({
      reporterId: req.user!.userId,
      reportedUserId: req.params.id,
      reason: String(req.body?.reason ?? 'Unsportsmanlike behavior'),
      details: String(req.body?.details ?? ''),
    });
    ok(res, report, 'Report submitted for administrator review', undefined, 201);
  })
);

// --- TOURNAMENTS ---
progressionRouter.get(
  '/tournaments',
  asyncHandler(async (_req, res) => {
    const list = await TournamentModel.find().sort({ startsAt: 1 }).lean();
    ok(res, list);
  })
);

progressionRouter.post(
  '/tournaments/:id/register',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) throw new AppError(403, 'GUEST_FORBIDDEN', 'Sign in to join tournaments');
    const t = await TournamentModel.findById(req.params.id);
    if (!t) throw new AppError(404, 'NOT_FOUND', 'Tournament not found');
    if (t.status !== 'REGISTRATION_OPEN') {
      throw new AppError(400, 'CLOSED', 'Tournament registration is closed');
    }
    if (t.participants.some((p) => p.userId === req.user!.userId)) {
      return ok(res, t, 'Already registered');
    }
    if (t.participants.length >= t.maxParticipants) {
      throw new AppError(400, 'FULL', 'Tournament is full');
    }
    t.participants.push({
      userId: req.user!.userId,
      username: req.user!.username,
      seed: t.participants.length + 1,
    });
    await t.save();
    ok(res, t, 'Registered for tournament');
  })
);

// --- ADMIN OVERVIEW & MODULES ---
progressionRouter.get(
  '/admin/overview',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      totalPlayers,
      publishedCards,
      totalMatches,
      completedMatches,
      openReports,
      activeRooms,
      recentAuditLogs,
    ] = await Promise.all([
      UserModel.countDocuments({ status: { $ne: 'DELETED' } }),
      CricketPlayerModel.countDocuments({ archived: false }),
      CardModel.countDocuments({ published: true, archived: false }),
      MatchModel.countDocuments(),
      MatchModel.countDocuments({ state: 'MATCH_COMPLETED' }),
      ReportModel.countDocuments({ status: 'OPEN' }),
      RoomModel.countDocuments({ status: { $ne: 'CLOSED' } }),
      AuditLogModel.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    ok(res, {
      totalUsers,
      totalPlayers,
      publishedCards,
      totalMatches,
      completedMatches,
      activeMatches: await matchService.getActiveMatchCount(),
      openReports,
      activeRooms,
      recentAuditLogs,
    });
  })
);

progressionRouter.get(
  '/admin/users',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const search = String(req.query.search ?? '').trim();
    const query: Record<string, unknown> = { status: { $ne: 'DELETED' } };
    if (search) {
      query.$or = [
        { username: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
      ];
    }
    const users = await UserModel.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    ok(res, users);
  })
);

progressionRouter.patch(
  '/admin/users/:id/status',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const status = req.body?.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE';
    const user = await UserModel.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    ).select('-passwordHash');
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');

    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: status === 'SUSPENDED' ? 'SUSPEND_USER' : 'RESTORE_USER',
      targetType: 'User',
      targetId: user._id.toString(),
      details: { username: user.username },
    });
    ok(res, user, `User status set to ${status}`);
  })
);

progressionRouter.get(
  '/admin/audit-logs',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (_req, res) => {
    const logs = await AuditLogModel.find().sort({ createdAt: -1 }).limit(100).lean();
    ok(res, logs);
  })
);

progressionRouter.get(
  '/admin/reports',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (_req, res) => {
    const reports = await ReportModel.find()
      .populate('reporterId', 'username')
      .populate('reportedUserId', 'username')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    ok(res, reports);
  })
);

progressionRouter.post(
  '/admin/announcements',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const ann = await AnnouncementModel.create({
      title: String(req.body?.title ?? ''),
      message: String(req.body?.message ?? ''),
      createdBy: req.user!.userId,
    });
    ok(res, ann, 'Announcement published', undefined, 201);
  })
);

progressionRouter.get(
  '/admin/config',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (_req, res) => {
    const configs = await GameConfigurationModel.find().lean();
    ok(res, configs);
  })
);

progressionRouter.put(
  '/admin/config',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const { key, value } = req.body ?? {};
    if (!key) throw new AppError(400, 'VALIDATION_ERROR', 'Configuration key required');
    const updated = await GameConfigurationModel.findOneAndUpdate(
      { key },
      { $set: { value, updatedBy: req.user!.username } },
      { new: true, upsert: true }
    );
    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: 'UPDATE_GAME_CONFIG',
      targetType: 'GameConfiguration',
      targetId: key,
      details: { value },
    });
    ok(res, updated, 'Configuration saved');
  })
);

const DEFAULT_MAINTENANCE = {
  enabled: false,
  endsAt: null as string | null,
  title: 'Scheduled Stadium & Pitch Maintenance',
  gameNews:
    'Season 4 Ranked Leagues are live! Climb from Gully League to Legends and unlock milestone Coins, Rare & Epic cards.',
  updateInfo:
    'Latest Update: 5-card starter squad balance, card-difference Ranked Trophy scoring, live cricket clash commentary, and redesigned stadium arena.',
  cricketDataNote:
    'Fresh T20I, ODI, and Test player stats synced across published Wicket Royale cards.',
};

progressionRouter.get(
  '/maintenance',
  asyncHandler(async (_req, res) => {
    const [cfg, recentCards] = await Promise.all([
      GameConfigurationModel.findOne({ key: 'MAINTENANCE_MODE' }).lean(),
      CardModel.find({ published: true, archived: false })
        .sort({ updatedAt: -1 })
        .limit(6)
        .populate<{ playerId: { fullName: string; countryCode: string; role: string } }>('playerId')
        .lean(),
    ]);

    const val = (cfg?.value ?? {}) as Partial<typeof DEFAULT_MAINTENANCE>;
    const recentCricketData = recentCards
      .filter((c) => c.playerId)
      .map((c) => ({
        id: c._id.toString(),
        playerName: c.playerId.fullName,
        countryCode: c.playerId.countryCode,
        role: c.playerId.role,
        format: c.format,
        rarity: c.rarity,
        overallRating: c.overallRating,
        matches: c.stats?.matches ?? null,
        runs: c.stats?.runs ?? null,
        wickets: c.stats?.wickets ?? null,
        battingAverage: c.stats?.battingAverage ?? null,
        bowlingAverage: c.stats?.bowlingAverage ?? null,
      }));

    ok(res, {
      enabled: Boolean(val.enabled),
      endsAt: val.endsAt ?? null,
      title: val.title || DEFAULT_MAINTENANCE.title,
      gameNews: val.gameNews || DEFAULT_MAINTENANCE.gameNews,
      updateInfo: val.updateInfo || DEFAULT_MAINTENANCE.updateInfo,
      cricketDataNote: val.cricketDataNote || DEFAULT_MAINTENANCE.cricketDataNote,
      recentCricketData,
    });
  })
);

progressionRouter.put(
  '/admin/maintenance',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const body = (req.body ?? {}) as {
      enabled?: boolean;
      durationMinutes?: number;
      endsAt?: string | null;
      title?: string;
      gameNews?: string;
      updateInfo?: string;
      cricketDataNote?: string;
    };

    const enabled = Boolean(body.enabled);
    const durationMinutes = Number(body.durationMinutes ?? 30);
    const endsAt = enabled
      ? body.endsAt ||
        (durationMinutes > 0
          ? new Date(Date.now() + durationMinutes * 60_000).toISOString()
          : null)
      : null;

    const value = {
      enabled,
      endsAt,
      title: String(body.title || DEFAULT_MAINTENANCE.title),
      gameNews: String(body.gameNews || DEFAULT_MAINTENANCE.gameNews),
      updateInfo: String(body.updateInfo || DEFAULT_MAINTENANCE.updateInfo),
      cricketDataNote: String(body.cricketDataNote || DEFAULT_MAINTENANCE.cricketDataNote),
    };

    const updated = await GameConfigurationModel.findOneAndUpdate(
      { key: 'MAINTENANCE_MODE' },
      { $set: { value, updatedBy: req.user!.username } },
      { new: true, upsert: true }
    );

    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: enabled ? 'ENABLE_MAINTENANCE_MODE' : 'DISABLE_MAINTENANCE_MODE',
      targetType: 'GameConfiguration',
      targetId: 'MAINTENANCE_MODE',
      details: value,
    });

    ok(res, updated.value, enabled ? 'Maintenance mode enabled' : 'Maintenance mode disabled');
  })
);

progressionRouter.get(
  '/announcements',
  asyncHandler(async (_req, res) => {
    const items = await AnnouncementModel.find({ active: true })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
    ok(res, items);
  })
);

progressionRouter.post(
  '/admin/tournaments',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const body = (req.body ?? {}) as {
      title?: string;
      description?: string;
      format?: 'TEST' | 'ODI' | 'T20I';
      deckSize?: number;
      maxParticipants?: number;
      rewardCoinsFirst?: number;
      startsAt?: string;
    };
    const title = String(body.title ?? '').trim();
    if (!title) throw new AppError(400, 'VALIDATION_ERROR', 'Tournament title is required');

    const format = (['TEST', 'ODI', 'T20I'].includes(String(body.format))
      ? String(body.format)
      : 'T20I') as 'TEST' | 'ODI' | 'T20I';
    const deckSize = [5, 10, 15, 20].includes(Number(body.deckSize))
      ? Number(body.deckSize)
      : 5;
    const maxParticipants = Math.min(64, Math.max(2, Number(body.maxParticipants ?? 16)));
    const rewardCoinsFirst = Math.max(0, Number(body.rewardCoinsFirst ?? 1000));
    const startsAt = body.startsAt
      ? new Date(body.startsAt)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    const created = await TournamentModel.create({
      title,
      description: String(body.description ?? ''),
      format,
      deckSize,
      maxParticipants,
      rewardCoinsFirst,
      status: 'REGISTRATION_OPEN',
      startsAt,
    });

    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: 'CREATE_TOURNAMENT',
      targetType: 'Tournament',
      targetId: created._id.toString(),
      details: { title, format, deckSize, rewardCoinsFirst },
    });

    ok(res, created, 'Tournament created', undefined, 201);
  })
);

progressionRouter.post(
  '/admin/users/:id/gift-card',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const userId = String(req.params.id);
    const cardId = String(req.body?.cardId ?? '').trim();
    if (!cardId) throw new AppError(400, 'VALIDATION_ERROR', 'cardId is required');

    const [targetUser, card] = await Promise.all([
      UserModel.findById(userId).select('_id username').lean(),
      CardModel.findById(cardId).populate<{ playerId: ICricketPlayer }>('playerId').lean(),
    ]);
    if (!targetUser) throw new AppError(404, 'USER_NOT_FOUND', 'Target user not found');
    if (!card) throw new AppError(404, 'CARD_NOT_FOUND', 'Card not found');

    await UserCollectionModel.findOneAndUpdate(
      { userId: targetUser._id, cardId: card._id },
      { $inc: { quantity: 1 } },
      { upsert: true, new: true }
    );

    const playerName = card.playerId?.fullName || card.cardName;
    await NotificationModel.create({
      userId: targetUser._id,
      category: 'GIFT_CARD',
      title: '🎁 Admin Card Gift!',
      body: `You received ${playerName} (${card.format} • ${card.rarity}) from Wicket Royale Admin!`,
    });

    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: 'GIFT_CARD',
      targetType: 'User',
      targetId: userId,
      details: { cardId, playerName, rarity: card.rarity, format: card.format },
    });

    ok(res, { username: targetUser.username, cardName: playerName }, 'Card gifted to user');
  })
);

progressionRouter.post(
  '/admin/notifications',
  requireAuth,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  asyncHandler(async (req, res) => {
    const { userId, title, body, category } = (req.body ?? {}) as {
      userId?: string;
      title?: string;
      body?: string;
      category?: string;
    };
    const cleanTitle = String(title ?? '').trim();
    const cleanBody = String(body ?? '').trim();
    if (!cleanTitle || !cleanBody) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Message title and body are required');
    }

    if (!userId || userId === 'ALL') {
      const users = await UserModel.find({ status: 'ACTIVE' }).select('_id').lean();
      if (users.length > 0) {
        await NotificationModel.insertMany(
          users.map((u) => ({
            userId: u._id,
            category: category || 'ADMIN_MESSAGE',
            title: cleanTitle,
            body: cleanBody,
          }))
        );
      }
      await AuditLogModel.create({
        actorId: req.user!.userId,
        actorName: req.user!.username,
        action: 'BROADCAST_INBOX_MESSAGE',
        targetType: 'Notification',
        targetId: 'ALL',
        details: { title: cleanTitle, recipients: users.length },
      });
      ok(res, { sentCount: users.length }, `Inbox message sent to ${users.length} users`, undefined, 201);
      return;
    }

    const target = await UserModel.findById(userId).select('_id username').lean();
    if (!target) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');

    const created = await NotificationModel.create({
      userId: target._id,
      category: category || 'ADMIN_MESSAGE',
      title: cleanTitle,
      body: cleanBody,
    });

    await AuditLogModel.create({
      actorId: req.user!.userId,
      actorName: req.user!.username,
      action: 'SEND_INBOX_MESSAGE',
      targetType: 'User',
      targetId: userId,
      details: { title: cleanTitle },
    });

    ok(res, created, `Inbox message sent to ${target.username}`, undefined, 201);
  })
);

