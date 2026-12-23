import mongoose, { Schema, type Document } from 'mongoose';
import type {
  GameMode,
  MatchEndReason,
  MatchLifecycleState,
  MatchRulesConfig,
} from '@wicket-royale/shared-types';

export interface IMatchParticipant {
  userId: string;
  username: string;
  isAI: boolean;
  isGuest: boolean;
  initialRating: number;
  finalRating: number | null;
  ratingDelta: number;
  finalCardCount: number;
  roundsWon: number;
}

export interface IMatch extends Document {
  matchId: string;
  mode: GameMode;
  state: MatchLifecycleState;
  rules: MatchRulesConfig;
  participants: IMatchParticipant[];
  winnerId: string | null;
  endReason: MatchEndReason | null;
  totalRounds: number;
  startedAt: Date;
  endedAt: Date | null;
  rewardsProcessed: boolean;
  ratingProcessed: boolean;
  snapshotJson: string | null;
  stateVersion: number | null;
  lastSeen: Record<string, number>;
  createdAt: Date;
  updatedAt: Date;
}

const matchSchema = new Schema<IMatch>(
  {
    matchId: { type: String, required: true, unique: true, index: true },
    mode: { type: String, required: true, index: true },
    state: { type: String, required: true, index: true },
    rules: { type: Schema.Types.Mixed, required: true },
    participants: [
      {
        userId: { type: String, required: true, index: true },
        username: { type: String, required: true },
        isAI: { type: Boolean, default: false },
        isGuest: { type: Boolean, default: false },
        initialRating: { type: Number, default: 0 },
        finalRating: { type: Number, default: null },
        ratingDelta: { type: Number, default: 0 },
        finalCardCount: { type: Number, default: 0 },
        roundsWon: { type: Number, default: 0 },
      },
    ],
    winnerId: { type: String, default: null },
    endReason: { type: String, default: null },
    totalRounds: { type: Number, default: 0 },
    startedAt: { type: Date, default: () => new Date() },
    endedAt: { type: Date, default: null },
    rewardsProcessed: { type: Boolean, default: false },
    ratingProcessed: { type: Boolean, default: false },
    snapshotJson: { type: String, default: null },
    // Guards against two server instances saving over each other.
    stateVersion: { type: Number, default: null },
    // userId -> last time that player's client asked for the match.
    lastSeen: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'matches' }
);

export const MatchModel = mongoose.model<IMatch>('Match', matchSchema);

export interface IMatchRound extends Document {
  matchId: string;
  roundId: string;
  roundNumber: number;
  activePlayerId: string;
  selectedStat: string;
  direction: 'HIGH' | 'LOW';
  player1Card: Record<string, unknown>;
  player2Card: Record<string, unknown>;
  player1Value: number | null;
  player2Value: number | null;
  outcome: string;
  winnerId: string | null;
  prizePileCountAfter: number;
  cardsTransferred: number;
  createdAt: Date;
}

const matchRoundSchema = new Schema<IMatchRound>(
  {
    matchId: { type: String, required: true, index: true },
    roundId: { type: String, required: true, unique: true },
    roundNumber: { type: Number, required: true },
    activePlayerId: { type: String, required: true },
    selectedStat: { type: String, required: true },
    direction: { type: String, enum: ['HIGH', 'LOW'], required: true },
    player1Card: { type: Schema.Types.Mixed, required: true },
    player2Card: { type: Schema.Types.Mixed, required: true },
    player1Value: { type: Number, default: null },
    player2Value: { type: Number, default: null },
    outcome: { type: String, required: true },
    winnerId: { type: String, default: null },
    prizePileCountAfter: { type: Number, default: 0 },
    cardsTransferred: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'match_rounds' }
);

export const MatchRoundModel = mongoose.model<IMatchRound>('MatchRound', matchRoundSchema);

export interface IRoom extends Document {
  code: string;
  hostUserId: string;
  hostUsername: string;
  guestUserId: string | null;
  guestUsername: string | null;
  hostReady: boolean;
  guestReady: boolean;
  status: 'WAITING' | 'IN_MATCH' | 'CLOSED';
  matchId: string | null;
  settings: {
    format: 'TEST' | 'ODI' | 'T20I';
    deckSize: 5 | 10 | 15 | 20;
    turnTimerSeconds: number;
    countryRestriction: string | null;
    rarityRestriction: string | null;
  };
  expiresAt: Date;
}

const roomSchema = new Schema<IRoom>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, index: true },
    hostUserId: { type: String, required: true, index: true },
    hostUsername: { type: String, required: true },
    guestUserId: { type: String, default: null },
    guestUsername: { type: String, default: null },
    hostReady: { type: Boolean, default: false },
    guestReady: { type: Boolean, default: false },
    status: { type: String, enum: ['WAITING', 'IN_MATCH', 'CLOSED'], default: 'WAITING' },
    matchId: { type: String, default: null },
    settings: {
      format: { type: String, enum: ['TEST', 'ODI', 'T20I'], default: 'T20I' },
      deckSize: { type: Number, enum: [5, 10, 15, 20], default: 10 },
      turnTimerSeconds: { type: Number, default: 20 },
      countryRestriction: { type: String, default: null },
      rarityRestriction: { type: String, default: null },
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 2 * 60 * 60 * 1000),
      index: { expires: 0 },
    },
  },
  { timestamps: true, collection: 'rooms' }
);

export const RoomModel = mongoose.model<IRoom>('Room', roomSchema);

export interface IRating extends Document {
  userId: mongoose.Types.ObjectId;
  username: string;
  countryCode: string;
  currentRating: number;
  highestRating: number;
  rankedMatches: number;
  wins: number;
  losses: number;
  draws: number;
  totalMatches: number;
  totalWins: number;
  currentStreak: number;
  bestStreak: number;
  season: number;
}

const ratingSchema = new Schema<IRating>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    username: { type: String, required: true },
    countryCode: { type: String, default: 'IND' },
    currentRating: { type: Number, default: 0, index: true },
    highestRating: { type: Number, default: 0 },
    rankedMatches: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    draws: { type: Number, default: 0 },
    totalMatches: { type: Number, default: 0 },
    totalWins: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    season: { type: Number, default: 4 },
  },
  { timestamps: true, collection: 'ratings' }
);

export const RatingModel = mongoose.model<IRating>('Rating', ratingSchema);

export interface IRatingHistory extends Document {
  userId: mongoose.Types.ObjectId;
  matchId: string;
  ratingBefore: number;
  ratingAfter: number;
  delta: number;
  outcome: 'WIN' | 'LOSS' | 'DRAW';
  createdAt: Date;
}

const ratingHistorySchema = new Schema<IRatingHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    matchId: { type: String, required: true },
    ratingBefore: { type: Number, required: true },
    ratingAfter: { type: Number, required: true },
    delta: { type: Number, required: true },
    outcome: { type: String, enum: ['WIN', 'LOSS', 'DRAW'], required: true },
  },
  { timestamps: true, collection: 'rating_history' }
);
ratingHistorySchema.index({ userId: 1, matchId: 1 }, { unique: true });

export const RatingHistoryModel = mongoose.model<IRatingHistory>(
  'RatingHistory',
  ratingHistorySchema
);

export interface IMatchmakingTicket extends Document {
  userId: string;
  username: string;
  isGuest: boolean;
  rating: number;
  mode: 'QUICK_PLAY' | 'RANKED';
  format: 'TEST' | 'ODI' | 'T20I';
  deckSize: number;
  status: 'SEARCHING' | 'MATCHED';
  matchId: string | null;
  createdAt: Date;
}

const matchmakingTicketSchema = new Schema<IMatchmakingTicket>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true },
    isGuest: { type: Boolean, default: false },
    rating: { type: Number, default: 0 },
    mode: { type: String, enum: ['QUICK_PLAY', 'RANKED'], required: true },
    format: { type: String, enum: ['TEST', 'ODI', 'T20I'], required: true },
    deckSize: { type: Number, required: true },
    status: { type: String, enum: ['SEARCHING', 'MATCHED'], default: 'SEARCHING', index: true },
    matchId: { type: String, default: null },
  },
  { timestamps: true, collection: 'matchmaking_tickets' }
);
matchmakingTicketSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 });

export const MatchmakingTicketModel = mongoose.model<IMatchmakingTicket>(
  'MatchmakingTicket',
  matchmakingTicketSchema
);

