import mongoose, { Schema, type Document } from 'mongoose';

export interface IAchievement extends Document {
  code: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  targetCount: number;
  category: string;
}

const achievementSchema = new Schema<IAchievement>(
  {
    code: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    rewardCoins: { type: Number, default: 100 },
    rewardXp: { type: Number, default: 50 },
    targetCount: { type: Number, default: 1 },
    category: { type: String, default: 'GENERAL' },
  },
  { timestamps: true, collection: 'achievements' }
);

export const AchievementModel = mongoose.model<IAchievement>('Achievement', achievementSchema);

export interface IUserAchievement extends Document {
  userId: mongoose.Types.ObjectId;
  achievementId: mongoose.Types.ObjectId;
  progress: number;
  completed: boolean;
  claimed: boolean;
  completedAt: Date | null;
}

const userAchievementSchema = new Schema<IUserAchievement>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    achievementId: { type: Schema.Types.ObjectId, ref: 'Achievement', required: true },
    progress: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
    claimed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'user_achievements' }
);
userAchievementSchema.index({ userId: 1, achievementId: 1 }, { unique: true });

export const UserAchievementModel = mongoose.model<IUserAchievement>(
  'UserAchievement',
  userAchievementSchema
);

export interface ITournament extends Document {
  title: string;
  description: string;
  format: 'TEST' | 'ODI' | 'T20I';
  deckSize: 5 | 10 | 15 | 20;
  maxParticipants: number;
  rewardCoinsFirst: number;
  status: 'DRAFT' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  startsAt: Date;
  participants: { userId: string; username: string; seed: number }[];
  bracketRounds: {
    round: number;
    matches: {
      matchCode: string;
      player1Id: string | null;
      player1Name: string | null;
      player2Id: string | null;
      player2Name: string | null;
      winnerId: string | null;
      matchId: string | null;
    }[];
  }[];
  championUserId: string | null;
}

const tournamentSchema = new Schema<ITournament>(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    format: { type: String, enum: ['TEST', 'ODI', 'T20I'], default: 'T20I' },
    deckSize: { type: Number, enum: [5, 10, 15, 20], default: 10 },
    maxParticipants: { type: Number, default: 16 },
    rewardCoinsFirst: { type: Number, default: 1000 },
    status: {
      type: String,
      enum: ['DRAFT', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'REGISTRATION_OPEN',
    },
    startsAt: { type: Date, required: true },
    participants: [{ userId: String, username: String, seed: Number }],
    bracketRounds: [
      {
        round: Number,
        matches: [
          {
            matchCode: String,
            player1Id: { type: String, default: null },
            player1Name: { type: String, default: null },
            player2Id: { type: String, default: null },
            player2Name: { type: String, default: null },
            winnerId: { type: String, default: null },
            matchId: { type: String, default: null },
          },
        ],
      },
    ],
    championUserId: { type: String, default: null },
  },
  { timestamps: true, collection: 'tournaments' }
);

export const TournamentModel = mongoose.model<ITournament>('Tournament', tournamentSchema);

const friendshipSchema = new Schema(
  {
    userA: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userB: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true, collection: 'friendships' }
);
friendshipSchema.index({ userA: 1, userB: 1 }, { unique: true });
export const FriendshipModel = mongoose.model('Friendship', friendshipSchema);

const friendRequestSchema = new Schema(
  {
    fromUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    toUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['PENDING', 'ACCEPTED', 'REJECTED'], default: 'PENDING' },
  },
  { timestamps: true, collection: 'friend_requests' }
);
export const FriendRequestModel = mongoose.model('FriendRequest', friendRequestSchema);

const blockedUserSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    blockedUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, collection: 'blocked_users' }
);
blockedUserSchema.index({ userId: 1, blockedUserId: 1 }, { unique: true });
export const BlockedUserModel = mongoose.model('BlockedUser', blockedUserSchema);

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    read: { type: Boolean, default: false, index: true },
    link: { type: String, default: null },
  },
  { timestamps: true, collection: 'notifications' }
);
export const NotificationModel = mongoose.model('Notification', notificationSchema);

const reportSchema = new Schema(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reportedUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reason: { type: String, required: true },
    details: { type: String, default: '' },
    status: { type: String, enum: ['OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED'], default: 'OPEN' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'reports' }
);
export const ReportModel = mongoose.model('Report', reportSchema);

const announcementSchema = new Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    active: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'announcements' }
);
export const AnnouncementModel = mongoose.model('Announcement', announcementSchema);

const gameConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: String, default: 'system' },
  },
  { timestamps: true, collection: 'game_configurations' }
);
export const GameConfigurationModel = mongoose.model('GameConfiguration', gameConfigSchema);

const auditLogSchema = new Schema(
  {
    actorId: { type: String, required: true, index: true },
    actorName: { type: String, required: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true },
    targetId: { type: String, default: '' },
    details: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'audit_logs' }
);
export const AuditLogModel = mongoose.model('AuditLog', auditLogSchema);

