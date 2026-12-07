import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@wicket-royale/validation';
import { env } from '../config/env.js';
import {
  clearAuthCookies,
  hashToken,
  REFRESH_COOKIE,
  requireAuth,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  type AuthPayload,
} from '../middleware/auth.js';
import { CardModel, CricketPlayerModel } from '../models/Cricket.js';
import {
  DeckModel,
  UserCollectionModel,
  WalletModel,
  WalletTransactionModel,
} from '../models/Economy.js';
import { RatingModel } from '../models/Gameplay.js';
import {
  PasswordResetTokenModel,
  SessionModel,
  UserModel,
  VerificationTokenModel,
} from '../models/User.js';
import { sendTransactionalEmail } from '../services/email.service.js';
import { AppError, asyncHandler, ok } from '../utils/response.js';

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' },
  },
});

authRouter.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid registration data', parsed.error.issues);
    }

    const { username, email, password } = parsed.data;
    const existing = await UserModel.findOne({
      $or: [{ email }, { username: new RegExp(`^${username}$`, 'i') }],
    });
    if (existing) {
      throw new AppError(409, 'ACCOUNT_EXISTS', 'Username or email is already registered');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await UserModel.create({
      username,
      email,
      passwordHash,
      role: 'PLAYER',
      emailVerified: env.NODE_ENV !== 'production',
    });

    // Initialize Rating (0 default), Wallet (500 starter coins), and Starter Collection (5 cards)
    await RatingModel.create({
      userId: user._id,
      username: user.username,
      countryCode: user.countryCode,
      currentRating: 0,
      highestRating: 0,
    });

    await WalletModel.create({ userId: user._id, balance: 500, lifetimeEarned: 500 });
    await WalletTransactionModel.create({
      userId: user._id,
      amount: 500,
      type: 'CREDIT',
      referenceId: 'WELCOME_BONUS',
      description: 'Welcome starter Royale Coins',
      idempotencyKey: `welcome:${user._id.toString()}`,
    });

    // Initialize 1 starter deck of 5 cards: 2 COMMON, 1 RARE, 1 EPIC, 1 LEGENDARY (excluding PAK & BAN)
    const excludedPlayers = await CricketPlayerModel.find({
      countryCode: { $in: ['PAK', 'BAN'] },
    })
      .select('_id')
      .lean();
    const excludedPlayerIds = excludedPlayers.map((p) => p._id);

    const baseCardFilter = {
      published: true,
      archived: false,
      format: 'T20I',
      playerId: { $nin: excludedPlayerIds },
    };

    const [commons, rares, epics, legendaries, allT20] = await Promise.all([
      CardModel.find({ ...baseCardFilter, rarity: 'COMMON' }).limit(20).lean(),
      CardModel.find({ ...baseCardFilter, rarity: 'RARE' }).limit(12).lean(),
      CardModel.find({ ...baseCardFilter, rarity: 'EPIC' }).limit(12).lean(),
      CardModel.find({ ...baseCardFilter, rarity: 'LEGENDARY' }).limit(12).lean(),
      CardModel.find(baseCardFilter).limit(20).lean(),
    ]);

    const pickRandom = <T,>(arr: T[], count: number): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = crypto.randomInt(0, i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.slice(0, count);
    };

    const starterMap = new Map<string, typeof commons[number]>();
    for (const c of [
      ...pickRandom(commons, 2),
      ...pickRandom(rares, 1),
      ...pickRandom(epics, 1),
      ...pickRandom(legendaries, 1),
      ...pickRandom(allT20, 5),
    ]) {
      if (starterMap.size >= 5) break;
      starterMap.set(c._id.toString(), c);
    }
    const starterCards = Array.from(starterMap.values());

    const ownedCardMap = new Map<string, typeof commons[number]>();
    for (const c of starterCards) {
      ownedCardMap.set(c._id.toString(), c);
    }

    if (starterCards.length > 0) {
      await DeckModel.create({
        userId: user._id,
        name: 'Starter Squad Alpha',
        format: 'T20I',
        cardIds: starterCards.map((c) => c._id),
      });
    }

    if (ownedCardMap.size > 0) {
      await UserCollectionModel.insertMany(
        Array.from(ownedCardMap.values()).map((c) => ({
          userId: user._id,
          cardId: c._id,
          quantity: 1,
          favourite: false,
        }))
      );
    }

    // Verification token
    const rawVerify = crypto.randomBytes(24).toString('hex');
    await VerificationTokenModel.create({
      userId: user._id,
      tokenHash: hashToken(rawVerify),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await sendTransactionalEmail({
      to: user.email,
      subject: 'Verify your Wicket Royale account',
      html: `<p>Welcome ${user.username}! Verify your account using token: <code>${rawVerify}</code></p>`,
    });

    const sessionPayload: AuthPayload = {
      userId: user._id.toString(),
      username: user.username,
      role: user.role,
      isGuest: false,
    };
    const refreshToken = signRefreshToken(sessionPayload);
    const session = await SessionModel.create({
      userId: user._id,
      refreshTokenHash: hashToken(refreshToken),
      userAgent: req.headers['user-agent'] ?? '',
      ipAddress: req.ip ?? '',
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    });

    const accessToken = signAccessToken({ ...sessionPayload, sessionId: session._id.toString() });
    setAuthCookies(res, accessToken, refreshToken, true);

    ok(
      res,
      {
        user: {
          id: user._id.toString(),
          username: user.username,
          email: user.email,
          role: user.role,
          level: user.level,
          xp: user.xp,
          emailVerified: user.emailVerified,
        },
        accessToken,
      },
      'Account registered successfully',
      undefined,
      201
    );
  })
);

authRouter.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid login request', parsed.error.issues);
    }

    const { identifier, password, rememberMe } = parsed.data;
    const user = await UserModel.findOne({
      $or: [{ email: identifier.toLowerCase() }, { username: identifier }],
    });

    // Constant-time-like check to prevent enumeration
    const hashToCheck = user?.passwordHash ?? '$2a$12$invalidhashplaceholder000000000000000000000000000';
    const valid = await bcrypt.compare(password, hashToCheck);

    if (!user || !valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/username or password');
    }
    if (user.status === 'SUSPENDED') {
      throw new AppError(403, 'ACCOUNT_SUSPENDED', 'Your account has been suspended');
    }
    if (user.status === 'DELETED') {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/username or password');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const payload: AuthPayload = {
      userId: user._id.toString(),
      username: user.username,
      role: user.role,
      isGuest: false,
    };
    const refreshToken = signRefreshToken(payload);
    const session = await SessionModel.create({
      userId: user._id,
      refreshTokenHash: hashToken(refreshToken),
      userAgent: req.headers['user-agent'] ?? '',
      ipAddress: req.ip ?? '',
      expiresAt: new Date(Date.now() + (rememberMe ? 14 : 1) * 24 * 60 * 60 * 1000),
    });

    const accessToken = signAccessToken({ ...payload, sessionId: session._id.toString() });
    setAuthCookies(res, accessToken, refreshToken, rememberMe);

    ok(res, {
      user: {
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        level: user.level,
        xp: user.xp,
        emailVerified: user.emailVerified,
      },
      accessToken,
    }, 'Signed in successfully');
  })
);

authRouter.post(
  '/guest',
  asyncHandler(async (_req, res) => {
    const guestId = `guest_${crypto.randomBytes(6).toString('hex')}`;
    const username = `Guest_${guestId.slice(-4).toUpperCase()}`;
    const payload: AuthPayload = {
      userId: guestId,
      username,
      role: 'GUEST',
      isGuest: true,
    };
    const accessToken = signAccessToken(payload);
    setAuthCookies(res, accessToken, '', false);

    ok(res, {
      user: {
        id: guestId,
        username,
        role: 'GUEST',
        isGuest: true,
      },
      accessToken,
    }, 'Guest session started');
  })
);

authRouter.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const refreshRaw = req.cookies?.[REFRESH_COOKIE];
    if (!refreshRaw) {
      throw new AppError(401, 'NO_REFRESH_TOKEN', 'Refresh token missing');
    }

    const decoded = jwt.verify(refreshRaw, env.JWT_REFRESH_SECRET) as AuthPayload;
    const session = await SessionModel.findOne({
      userId: decoded.userId,
      refreshTokenHash: hashToken(refreshRaw),
      revoked: false,
    });
    if (!session || session.expiresAt < new Date()) {
      throw new AppError(401, 'SESSION_REVOKED', 'Session expired or revoked');
    }

    const user = await UserModel.findById(decoded.userId);
    if (!user || user.status !== 'ACTIVE') {
      throw new AppError(401, 'ACCOUNT_INACTIVE', 'Account unavailable');
    }

    const accessToken = signAccessToken({
      userId: user._id.toString(),
      username: user.username,
      role: user.role,
      isGuest: false,
      sessionId: session._id.toString(),
    });
    setAuthCookies(res, accessToken, refreshRaw, true);
    ok(res, { accessToken }, 'Session refreshed');
  })
);

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const refreshRaw = req.cookies?.[REFRESH_COOKIE];
    if (refreshRaw) {
      await SessionModel.updateOne(
        { refreshTokenHash: hashToken(refreshRaw) },
        { $set: { revoked: true } }
      );
    }
    clearAuthCookies(res);
    ok(res, {}, 'Signed out');
  })
);

authRouter.post(
  '/verify-email',
  asyncHandler(async (req, res) => {
    const token = String(req.body?.token ?? '');
    if (!token) throw new AppError(400, 'VALIDATION_ERROR', 'Verification token required');

    const record = await VerificationTokenModel.findOne({
      tokenHash: hashToken(token),
      used: false,
      expiresAt: { $gt: new Date() },
    });
    if (!record) {
      throw new AppError(400, 'INVALID_TOKEN', 'Verification token is invalid or expired');
    }
    record.used = true;
    await record.save();
    await UserModel.updateOne({ _id: record.userId }, { $set: { emailVerified: true } });

    ok(res, {}, 'Email verified successfully');
  })
);

authRouter.post(
  '/forgot-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Valid email required');
    }
    const user = await UserModel.findOne({ email: parsed.data.email });
    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      await PasswordResetTokenModel.create({
        userId: user._id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      await sendTransactionalEmail({
        to: user.email,
        subject: 'Wicket Royale Password Reset',
        html: `<p>Use this single-use token to reset your password: <code>${rawToken}</code></p>`,
      });
    }
    // Always return generic success to prevent account enumeration
    ok(res, {}, 'If an account exists for that email, reset instructions have been sent');
  })
);

authRouter.post(
  '/reset-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid reset request', parsed.error.issues);
    }

    const record = await PasswordResetTokenModel.findOne({
      tokenHash: hashToken(parsed.data.token),
      used: false,
      expiresAt: { $gt: new Date() },
    });
    if (!record) {
      throw new AppError(400, 'INVALID_TOKEN', 'Reset token is invalid or expired');
    }
    record.used = true;
    await record.save();

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await UserModel.updateOne({ _id: record.userId }, { $set: { passwordHash } });
    await SessionModel.updateMany({ userId: record.userId }, { $set: { revoked: true } });

    ok(res, {}, 'Password has been reset');
  })
);

authRouter.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user?.isGuest) {
      throw new AppError(403, 'GUEST_FORBIDDEN', 'Guests cannot change password');
    }
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid password', parsed.error.issues);
    }

    const user = await UserModel.findById(req.user!.userId);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');

    const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!valid) throw new AppError(401, 'INVALID_PASSWORD', 'Current password is incorrect');

    user.passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await user.save();
    await SessionModel.updateMany({ userId: user._id }, { $set: { revoked: true } });

    ok(res, {}, 'Password updated');
  })
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user?.isGuest) {
      return ok(res, {
        user: {
          id: req.user.userId,
          username: req.user.username,
          role: 'GUEST',
          isGuest: true,
          level: 1,
          xp: 0,
        },
      });
    }

    const user = await UserModel.findById(req.user!.userId)
      .select('-passwordHash')
      .lean();
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');

    const wallet = await WalletModel.findOne({ userId: user._id }).lean();
    const rating = await RatingModel.findOne({ userId: user._id }).lean();

    ok(res, {
      user: {
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        level: user.level,
        xp: user.xp,
        countryCode: user.countryCode,
        emailVerified: user.emailVerified,
        isGuest: false,
        coins: wallet?.balance ?? 0,
        rating: rating?.currentRating ?? 0,
      },
    });
  })
);

authRouter.delete(
  '/account',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user?.isGuest) {
      clearAuthCookies(res);
      return ok(res, {}, 'Guest session ended');
    }
    await UserModel.updateOne(
      { _id: req.user!.userId },
      { $set: { status: 'DELETED', email: `deleted_${Date.now()}_${req.user!.userId}@deleted.local` } }
    );
    await SessionModel.updateMany({ userId: req.user!.userId }, { $set: { revoked: true } });
    clearAuthCookies(res);
    ok(res, {}, 'Account deleted');
  })
);

