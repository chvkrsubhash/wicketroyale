import { z } from 'zod';

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username must be at most 24 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores'),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(true),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  password: registerSchema.shape.password,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: registerSchema.shape.password,
});

export const cricketFormatSchema = z.enum(['TEST', 'ODI', 'T20I']);
export const playerRoleSchema = z.enum(['BATSMAN', 'BOWLER', 'ALL_ROUNDER', 'WICKETKEEPER']);
export const cardRaritySchema = z.enum(['COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC']);
export const cardEditionSchema = z.enum([
  'ODI',
  'TEST',
  'T20',
  'LEGENDS',
  'CHAMPIONSHIP',
  'SPECIAL',
]);

export const statKeySchema = z.enum([
  'matches',
  'innings',
  'runs',
  'highestScore',
  'battingAverage',
  'battingStrikeRate',
  'centuries',
  'halfCenturies',
  'fours',
  'sixes',
  'wickets',
  'bowlingAverage',
  'bowlingEconomy',
  'bowlingStrikeRate',
  'fiveWicketHauls',
  'catches',
  'stumpings',
]);

export const createPlayerSchema = z.object({
  playerCode: z.string().trim().min(2).max(32),
  fullName: z.string().trim().min(2).max(100),
  displayName: z.string().trim().min(2).max(40),
  country: z.string().trim().min(2).max(60),
  countryCode: z.string().trim().min(2).max(4).toUpperCase(),
  imageUrl: z.string().trim().min(1).optional().default('/images/default-player.svg'),
  role: playerRoleSchema,
  battingStyle: z.string().trim().min(2).max(60).optional().default('Right-hand bat'),
  bowlingStyle: z.string().trim().max(60).nullable().optional().default(null),
  careerStartYear: z.number().int().min(1877).max(2026),
  careerEndYear: z.number().int().min(1877).max(2026).nullable().optional().default(null),
  active: z.boolean().optional().default(true),
  biography: z.string().trim().max(1500).optional().default(''),
  statsSource: z.string().trim().max(200).optional().default('Wicket Royale Fictional Dataset v1'),
  verificationStatus: z.enum(['UNVERIFIED', 'VERIFIED', 'FICTIONAL']).optional().default('FICTIONAL'),
});

export const cardStatsSnapshotSchema = z.object({
  matches: z.number().int().min(0).nullable(),
  innings: z.number().int().min(0).nullable(),
  notOuts: z.number().int().min(0).nullable(),
  runs: z.number().int().min(0).nullable(),
  highestScore: z.number().int().min(0).nullable(),
  highestScoreNotOut: z.boolean().optional().default(false),
  battingAverage: z.number().min(0).nullable(),
  ballsFaced: z.number().int().min(0).nullable(),
  battingStrikeRate: z.number().min(0).nullable(),
  centuries: z.number().int().min(0).nullable(),
  halfCenturies: z.number().int().min(0).nullable(),
  fours: z.number().int().min(0).nullable(),
  sixes: z.number().int().min(0).nullable(),
  bowlingInnings: z.number().int().min(0).nullable(),
  ballsBowled: z.number().int().min(0).nullable(),
  runsConceded: z.number().int().min(0).nullable(),
  wickets: z.number().int().min(0).nullable(),
  bestBowling: z.string().nullable(),
  bowlingAverage: z.number().min(0).nullable(),
  bowlingEconomy: z.number().min(0).nullable(),
  bowlingStrikeRate: z.number().min(0).nullable(),
  fourWicketHauls: z.number().int().min(0).nullable().optional().default(null),
  fiveWicketHauls: z.number().int().min(0).nullable(),
  tenWicketHauls: z.number().int().min(0).nullable(),
  catches: z.number().int().min(0).nullable(),
  stumpings: z.number().int().min(0).nullable(),
  runOuts: z.number().int().min(0).nullable(),
});

export const createCardSchema = z.object({
  serialCode: z.string().trim().min(3).max(24),
  playerId: z.string().min(1),
  cardName: z.string().trim().min(2).max(80),
  edition: cardEditionSchema,
  format: cricketFormatSchema,
  rarity: cardRaritySchema,
  artworkUrl: z.string().trim().min(1).optional(),
  stats: cardStatsSnapshotSchema,
  published: z.boolean().optional().default(true),
});

export const startPracticeMatchSchema = z.object({
  format: cricketFormatSchema.default('T20I'),
  deckSize: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]).default(10),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD', 'EXPERT']).default('MEDIUM'),
  isTutorial: z.boolean().optional().default(false),
  turnTimerSeconds: z.number().int().min(0).max(120).optional().default(25),
  competitionCategory: z.enum(['MENS', 'WOMENS']).optional(),
  roleFilter: playerRoleSchema.optional(),
  legendsOnly: z.boolean().optional(),
  modernEraOnly: z.boolean().optional(),
  playerCountry: z.string().trim().max(4).optional(),
  opponentCountry: z.string().trim().max(4).optional(),
});

export const createRoomSchema = z.object({
  format: cricketFormatSchema.default('T20I'),
  deckSize: z.union([z.literal(5), z.literal(10), z.literal(15), z.literal(20)]).default(10),
  turnTimerSeconds: z.number().int().min(10).max(60).default(20),
  countryRestriction: z.string().trim().max(4).nullable().optional().default(null),
  rarityRestriction: cardRaritySchema.nullable().optional().default(null),
});

export const joinRoomSchema = z.object({
  code: z.string().trim().min(4).max(12).toUpperCase(),
});

export const createDeckSchema = z.object({
  name: z.string().trim().min(2).max(50),
  format: cricketFormatSchema,
  cardIds: z.array(z.string().min(1)).min(5).max(20),
});

