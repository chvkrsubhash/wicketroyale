import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createRoomSchema, joinRoomSchema } from '@wicket-royale/validation';
import { requireAuth } from '../middleware/auth.js';
import { RatingModel, RoomModel } from '../models/Gameplay.js';
import { matchService } from '../services/match.service.js';
import { AppError, asyncHandler, ok } from '../utils/response.js';

export const roomsRouter = Router();

const joinLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 25,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many room join attempts' } },
});

roomsRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) {
      throw new AppError(403, 'GUEST_FORBIDDEN', 'Register or sign in to create private rooms');
    }
    const parsed = createRoomSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid room settings', parsed.error.issues);
    }

    const code = crypto.randomBytes(3).toString('hex').toUpperCase();
    const room = await RoomModel.create({
      code,
      hostUserId: req.user!.userId,
      hostUsername: req.user!.username,
      hostReady: true,
      settings: parsed.data,
    });

    ok(res, room, 'Private room created', undefined, 201);
  })
);

roomsRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rooms = await RoomModel.find({
      $or: [{ hostUserId: req.user!.userId }, { guestUserId: req.user!.userId }],
      status: { $ne: 'CLOSED' },
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    ok(res, rooms);
  })
);

roomsRouter.post(
  '/join',
  requireAuth,
  joinLimiter,
  asyncHandler(async (req, res) => {
    if (req.user!.isGuest) {
      throw new AppError(403, 'GUEST_FORBIDDEN', 'Register or sign in to join private rooms');
    }
    const parsed = joinRoomSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Valid room code required');
    }

    const room = await RoomModel.findOne({ code: parsed.data.code, status: 'WAITING' });
    if (!room) throw new AppError(404, 'ROOM_NOT_FOUND', 'Room not found or already started');

    if (room.hostUserId === req.user!.userId) {
      return ok(res, room, 'Rejoined your room');
    }
    if (room.guestUserId && room.guestUserId !== req.user!.userId) {
      throw new AppError(409, 'ROOM_FULL', 'Private room already has two players');
    }

    room.guestUserId = req.user!.userId;
    room.guestUsername = req.user!.username;
    room.guestReady = false;
    await room.save();

    ok(res, room, 'Joined private room');
  })
);

roomsRouter.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const idParam = String(req.params.id);
    const room = await RoomModel.findOne({
      $or: [{ _id: idParam.match(/^[0-9a-fA-F]{24}$/) ? idParam : null }, { code: idParam.toUpperCase() }],
    }).lean();
    if (!room) throw new AppError(404, 'ROOM_NOT_FOUND', 'Room not found');
    ok(res, room);
  })
);

roomsRouter.post(
  '/:id/ready',
  requireAuth,
  asyncHandler(async (req, res) => {
    const room = await RoomModel.findById(req.params.id);
    if (!room) throw new AppError(404, 'ROOM_NOT_FOUND', 'Room not found');

    if (room.hostUserId === req.user!.userId) room.hostReady = !room.hostReady;
    else if (room.guestUserId === req.user!.userId) room.guestReady = !room.guestReady;
    else throw new AppError(403, 'FORBIDDEN', 'Not a member of this room');

    await room.save();
    ok(res, room);
  })
);

roomsRouter.post(
  '/:id/start',
  requireAuth,
  asyncHandler(async (req, res) => {
    const room = await RoomModel.findById(req.params.id);
    if (!room) throw new AppError(404, 'ROOM_NOT_FOUND', 'Room not found');
    if (room.hostUserId !== req.user!.userId) {
      throw new AppError(403, 'FORBIDDEN', 'Only the room host can start the match');
    }
    if (!room.guestUserId || !room.guestUsername) {
      throw new AppError(400, 'OPPONENT_REQUIRED', 'Waiting for an opponent to join');
    }
    if (!room.guestReady) {
      throw new AppError(400, 'NOT_READY', 'Opponent is not ready yet');
    }

    const [r1, r2] = await Promise.all([
      RatingModel.findOne({ userId: room.hostUserId }).lean(),
      RatingModel.findOne({ userId: room.guestUserId }).lean(),
    ]);

    const matchId = await matchService.startMultiplayerMatch({
      mode: 'PRIVATE',
      format: room.settings.format,
      deckSize: room.settings.deckSize,
      turnTimerSeconds: room.settings.turnTimerSeconds,
      countryRestriction: room.settings.countryRestriction,
      rarityRestriction: room.settings.rarityRestriction as
        | 'COMMON'
        | 'RARE'
        | 'EPIC'
        | 'LEGENDARY'
        | 'MYTHIC'
        | null,
      player1: {
        userId: room.hostUserId,
        username: room.hostUsername,
        rating: r1?.currentRating ?? 1000,
        isGuest: false,
      },
      player2: {
        userId: room.guestUserId,
        username: room.guestUsername,
        rating: r2?.currentRating ?? 1000,
        isGuest: false,
      },
    });

    room.status = 'IN_MATCH';
    room.matchId = matchId;
    await room.save();

    ok(res, { room, matchId }, 'Private match started');
  })
);

