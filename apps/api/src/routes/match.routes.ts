import { Router } from 'express';
import { startPracticeMatchSchema, statKeySchema } from '@wicket-royale/validation';
import { requireAuth } from '../middleware/auth.js';
import { MatchModel, MatchRoundModel, RatingModel } from '../models/Gameplay.js';
import { matchService } from '../services/match.service.js';
import { AppError, asyncHandler, ok } from '../utils/response.js';

export const matchRouter = Router();

matchRouter.post(
  '/practice',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = startPracticeMatchSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid practice match configuration', parsed.error.issues);
    }

    const state = await matchService.startPracticeMatch({
      userId: req.user!.userId,
      username: req.user!.username,
      isGuest: req.user!.isGuest,
      ...parsed.data,
    });

    ok(res, state, 'Practice match started', undefined, 201);
  })
);

matchRouter.post(
  '/matchmaking/bot-fallback',
  requireAuth,
  asyncHandler(async (req, res) => {
    const mode = req.body?.mode === 'RANKED' ? 'RANKED' : 'QUICK_PLAY';
    const format = (['TEST', 'ODI', 'T20I'].includes(String(req.body?.format))
      ? String(req.body.format)
      : 'T20I') as 'TEST' | 'ODI' | 'T20I';
    const rawSize = Number(req.body?.deckSize ?? 5);
    const deckSize = ([5, 10, 15, 20].includes(rawSize) ? rawSize : 5) as 5 | 10 | 15 | 20;

    const ratingDoc = req.user!.isGuest
      ? null
      : await RatingModel.findOne({ userId: req.user!.userId }).lean();
    const rating = ratingDoc?.currentRating ?? 0;

    const result = await matchService.startBotFallbackMatch({
      userId: req.user!.userId,
      username: req.user!.username,
      rating,
      isGuest: req.user!.isGuest,
      mode,
      format,
      deckSize,
      turnTimerSeconds: 20,
    });

    ok(res, result, 'Bot opponent matched', undefined, 201);
  })
);

matchRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 15)));
    const mode = String(req.query.mode ?? '').trim().toUpperCase();

    const query: Record<string, unknown> = {
      'participants.userId': req.user!.userId,
    };
    if (mode && mode !== 'ALL') query.mode = mode;

    const [items, total] = await Promise.all([
      MatchModel.find(query)
        .select('-snapshotJson')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      MatchModel.countDocuments(query),
    ]);

    ok(res, items, 'Match history retrieved', { page, limit, total, totalPages: Math.ceil(total / limit) });
  })
);

matchRouter.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const match = await MatchModel.findOne({ matchId: req.params.id })
      .select('-snapshotJson')
      .lean();
    if (!match) throw new AppError(404, 'MATCH_NOT_FOUND', 'Match not found');

    const isParticipant = match.participants.some((p) => p.userId === req.user!.userId);
    const isAdmin = req.user!.role === 'ADMIN' || req.user!.role === 'SUPER_ADMIN';
    if (!isParticipant && !isAdmin) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this match');
    }

    ok(res, match);
  })
);

matchRouter.get(
  '/:id/rounds',
  requireAuth,
  asyncHandler(async (req, res) => {
    const match = await MatchModel.findOne({ matchId: req.params.id }).select('participants').lean();
    if (!match) throw new AppError(404, 'MATCH_NOT_FOUND', 'Match not found');

    const isParticipant = match.participants.some((p) => p.userId === req.user!.userId);
    const isAdmin = req.user!.role === 'ADMIN' || req.user!.role === 'SUPER_ADMIN';
    if (!isParticipant && !isAdmin) {
      throw new AppError(403, 'FORBIDDEN', 'Forbidden');
    }

    const rounds = await MatchRoundModel.find({ matchId: req.params.id })
      .sort({ roundNumber: 1 })
      .lean();
    ok(res, rounds);
  })
);

matchRouter.get(
  '/:id/state',
  requireAuth,
  asyncHandler(async (req, res) => {
    const state = await matchService.getSanitizedState(String(req.params.id), req.user!.userId);
    ok(res, state);
  })
);

matchRouter.post(
  '/:id/toss',
  requireAuth,
  asyncHandler(async (req, res) => {
    const call = req.body?.call === 'TAILS' ? 'TAILS' : 'HEADS';
    const state = await matchService.performPreMatchToss(
      String(req.params.id),
      req.user!.userId,
      call
    );
    ok(res, state, 'Coin toss completed');
  })
);

matchRouter.post(
  '/:id/select',
  requireAuth,
  asyncHandler(async (req, res) => {
    const statParsed = statKeySchema.safeParse(req.body?.stat);
    if (!statParsed.success) {
      throw new AppError(400, 'INVALID_STAT', 'Invalid statistic key');
    }

    const state = await matchService.submitAttributeSelection({
      matchId: String(req.params.id),
      actorId: req.user!.userId,
      stat: statParsed.data,
      roundId: typeof req.body?.roundId === 'string' ? req.body.roundId : undefined,
    });
    ok(res, state, 'Statistic compared');
  })
);

matchRouter.post(
  '/:id/surrender',
  requireAuth,
  asyncHandler(async (req, res) => {
    const state = await matchService.surrender(String(req.params.id), req.user!.userId);
    ok(res, state, 'Match surrendered');
  })
);

