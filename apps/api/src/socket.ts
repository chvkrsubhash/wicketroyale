import type { Server as HttpServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import { statKeySchema } from '@wicket-royale/validation';
import type { CricketFormat } from '@wicket-royale/shared-types';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { ACCESS_COOKIE, type AuthPayload } from './middleware/auth.js';
import { RatingModel, RoomModel } from './models/Gameplay.js';
import { matchService } from './services/match.service.js';

interface QueueEntry {
  userId: string;
  username: string;
  isGuest: boolean;
  rating: number;
  mode: 'QUICK_PLAY' | 'RANKED';
  format: CricketFormat;
  deckSize: 5 | 10 | 15 | 20;
  joinedAt: number;
  socketId: string;
  botTimer?: NodeJS.Timeout;
}

const matchmakingQueue = new Map<string, QueueEntry>();

function removeFromQueue(userId: string) {
  const existing = matchmakingQueue.get(userId);
  if (existing?.botTimer) {
    clearTimeout(existing.botTimer);
  }
  matchmakingQueue.delete(userId);
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k) out[k] = decodeURIComponent(rest.join('='));
  }
  return out;
}

export function setupSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.FRONTEND_URL,
      credentials: true,
    },
  });

  matchService.attachSocketServer(io);

  io.use((socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        cookies[ACCESS_COOKIE];
      if (!token) {
        return next(new Error('UNAUTHORIZED'));
      }
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthPayload;
      socket.data.user = decoded;
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as AuthPayload;
    socket.join(`user:${user.userId}`);
    logger.debug({ userId: user.userId, socketId: socket.id }, 'Socket connected');

    // --- MATCHMAKING ---
    socket.on(
      'matchmaking:join',
      async (
        payload: { mode?: 'QUICK_PLAY' | 'RANKED'; format?: CricketFormat; deckSize?: 5 | 10 | 15 | 20 },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        if (user.isGuest && payload?.mode === 'RANKED') {
          return ack?.({ ok: false, error: 'Register to play Ranked Battles' });
        }
        if (matchmakingQueue.has(user.userId)) {
          return ack?.({ ok: false, error: 'Already in matchmaking queue' });
        }

        const mode = payload?.mode === 'RANKED' ? 'RANKED' : 'QUICK_PLAY';
        const format: CricketFormat =
          payload?.format === 'ODI' || payload?.format === 'TEST' ? payload.format : 'T20I';
        const deckSize = ([5, 10, 15, 20].includes(Number(payload?.deckSize))
          ? Number(payload?.deckSize)
          : 10) as 5 | 10 | 15 | 20;

        const ratingDoc = user.isGuest
          ? null
          : await RatingModel.findOne({ userId: user.userId }).lean();
        const rating = ratingDoc?.currentRating ?? 1000;

        const entry: QueueEntry = {
          userId: user.userId,
          username: user.username,
          isGuest: user.isGuest,
          rating,
          mode,
          format,
          deckSize,
          joinedAt: Date.now(),
          socketId: socket.id,
        };

        // Try immediate human match
        let matchedOpponent: QueueEntry | null = null;
        for (const [oppId, opp] of matchmakingQueue.entries()) {
          if (oppId === user.userId) continue;
          if (opp.mode !== entry.mode || opp.format !== entry.format || opp.deckSize !== entry.deckSize) {
            continue;
          }
          if (mode === 'RANKED') {
            const waitSec = (Date.now() - opp.joinedAt) / 1000;
            const maxDiff = 150 + Math.floor(waitSec / 5) * 75;
            if (Math.abs(opp.rating - entry.rating) > maxDiff) continue;
          }
          matchedOpponent = opp;
          break;
        }

        if (matchedOpponent) {
          removeFromQueue(matchedOpponent.userId);
          try {
            const matchId = await matchService.startMultiplayerMatch({
              mode,
              format,
              deckSize,
              turnTimerSeconds: 20,
              player1: {
                userId: matchedOpponent.userId,
                username: matchedOpponent.username,
                rating: matchedOpponent.rating,
                isGuest: matchedOpponent.isGuest,
              },
              player2: {
                userId: entry.userId,
                username: entry.username,
                rating: entry.rating,
                isGuest: user.isGuest,
              },
            });

            io.to(`user:${matchedOpponent.userId}`).emit('matchmaking:found', { matchId });
            io.to(`user:${entry.userId}`).emit('matchmaking:found', { matchId });
            return ack?.({ ok: true });
          } catch (err) {
            return ack?.({ ok: false, error: (err as Error).message });
          }
        }

        // Fallback to a +-50 rating bot if searching exceeds 10 seconds
        entry.botTimer = setTimeout(async () => {
          const queued = matchmakingQueue.get(entry.userId);
          if (!queued) return;
          matchmakingQueue.delete(entry.userId);
          try {
            const { matchId, botUsername, botRating } =
              await matchService.startBotFallbackMatch({
                userId: queued.userId,
                username: queued.username,
                rating: queued.rating,
                isGuest: queued.isGuest,
                mode: queued.mode,
                format: queued.format,
                deckSize: queued.deckSize,
                turnTimerSeconds: 20,
              });
            logger.info(
              { userId: queued.userId, matchId, botUsername, botRating },
              'Matchmaking 10s timeout -> matched with +-50 rating bot'
            );
            io.to(`user:${queued.userId}`).emit('matchmaking:found', {
              matchId,
              isBotFallback: true,
              botUsername,
              botRating,
            });
          } catch (err) {
            logger.error({ err, userId: queued.userId }, 'Bot fallback matchmaking failed');
            io.to(`user:${queued.userId}`).emit('match:error', {
              message: (err as Error).message,
            });
          }
        }, 10_000);

        matchmakingQueue.set(user.userId, entry);
        socket.emit('matchmaking:queued', { mode, format, deckSize });
        ack?.({ ok: true });
      }
    );

    socket.on('matchmaking:cancel', () => {
      removeFromQueue(user.userId);
      socket.emit('matchmaking:cancelled');
    });

    // --- PRIVATE ROOMS ---
    socket.on('room:join-channel', async (roomId: string) => {
      const room = await RoomModel.findById(roomId).lean();
      if (!room) return;
      if (room.hostUserId !== user.userId && room.guestUserId !== user.userId) return;
      socket.join(`room:${roomId}`);
      io.to(`room:${roomId}`).emit('room:updated', room);
    });

    socket.on('room:notify-start', async (roomId: string, matchId: string) => {
      const room = await RoomModel.findById(roomId).lean();
      if (!room || room.hostUserId !== user.userId) return;
      io.to(`room:${roomId}`).emit('match:started', { matchId });
    });

    // --- MATCH PLAY ---
    socket.on('match:join', async (matchId: string) => {
      try {
        const state = await matchService.getSanitizedState(matchId, user.userId);
        socket.join(`match:${matchId}`);
        socket.data.activeMatchId = matchId;
        matchService.handlePlayerReconnect(matchId, user.userId);
        socket.emit('match:state', state);
      } catch (err) {
        socket.emit('match:error', { message: (err as Error).message });
      }
    });

    socket.on(
      'match:select-attribute',
      async (
        payload: { matchId: string; stat: string; roundId?: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        try {
          const parsedStat = statKeySchema.safeParse(payload?.stat);
          if (!parsedStat.success) {
            return ack?.({ ok: false, error: 'Invalid statistic' });
          }
          await matchService.submitAttributeSelection({
            matchId: payload.matchId,
            actorId: user.userId,
            stat: parsedStat.data,
            roundId: payload.roundId,
          });
          ack?.({ ok: true });
        } catch (err) {
          ack?.({ ok: false, error: (err as Error).message });
        }
      }
    );

    socket.on('match:surrender', async (matchId: string) => {
      try {
        await matchService.surrender(matchId, user.userId);
      } catch (err) {
        socket.emit('match:error', { message: (err as Error).message });
      }
    });

    socket.on('disconnect', () => {
      removeFromQueue(user.userId);
      const activeMatchId = socket.data.activeMatchId as string | undefined;
      if (activeMatchId) {
        matchService.handlePlayerDisconnect(activeMatchId, user.userId);
      }
    });
  });

  return io;
}

