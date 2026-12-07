import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { authRouter } from './routes/auth.routes.js';
import { matchRouter } from './routes/match.routes.js';
import { playersCardsRouter } from './routes/players-cards.routes.js';
import { progressionRouter } from './routes/progression.routes.js';
import { roomsRouter } from './routes/rooms.routes.js';
import { AppError, fail } from './utils/response.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: [env.FRONTEND_URL, 'http://localhost:3001'],
      credentials: true,
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  const openApiSpec = {
    openapi: '3.0.3',
    info: { title: 'Wicket Royale API', version: '1.0.0' },
    servers: [{ url: '/api/v1' }],
    paths: {
      '/auth/register': { post: { summary: 'Register player account' } },
      '/auth/login': { post: { summary: 'Sign in with email or username' } },
      '/auth/guest': { post: { summary: 'Start guest session' } },
      '/players': { get: { summary: 'List cricket players' } },
      '/cards': { get: { summary: 'List published cricket cards' } },
      '/matches/practice': { post: { summary: 'Start practice or tutorial match vs AI' } },
      '/rooms': { post: { summary: 'Create private room' } },
      '/leaderboard': { get: { summary: 'Get global Elo leaderboard' } },
      '/packs': { get: { summary: 'List virtual card packs' } },
    },
  };
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1', playersCardsRouter);
  app.use('/api/v1/matches', matchRouter);
  app.use('/api/v1/rooms', roomsRouter);
  app.use('/api/v1', progressionRouter);

  app.use((_req, res) => {
    fail(res, 404, 'NOT_FOUND', 'API endpoint not found');
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      return fail(res, err.statusCode, err.code, err.message, err.details);
    }
    logger.error({ err }, 'Unhandled API error');
    return fail(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
  });

  return app;
}

