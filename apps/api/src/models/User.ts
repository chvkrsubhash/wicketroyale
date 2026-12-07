import mongoose, { Schema, type Document } from 'mongoose';
import type { UserRole } from '@wicket-royale/shared-types';

export interface IUser extends Document {
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  emailVerified: boolean;
  avatarUrl: string;
  countryCode: string;
  level: number;
  xp: number;
  claimedLevelRewards: number[];
  isGuest: boolean;
  lastLoginAt: Date | null;
  dailyLoginStreak: number;
  lastDailyClaimAt: Date | null;
  notificationPreferences: {
    emailMatchInvites: boolean;
    emailTournaments: boolean;
    emailSecurity: boolean;
  };
  privacySettings: {
    allowFriendRequests: boolean;
    showOnlineStatus: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, trim: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['GUEST', 'PLAYER', 'ADMIN', 'SUPER_ADMIN'],
      default: 'PLAYER',
      index: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED', 'DELETED'],
      default: 'ACTIVE',
      index: true,
    },
    emailVerified: { type: Boolean, default: false },
    avatarUrl: { type: String, default: '' },
    countryCode: { type: String, default: 'IND' },
    level: { type: Number, default: 1, min: 1 },
    xp: { type: Number, default: 0, min: 0 },
    claimedLevelRewards: { type: [Number], default: [] },
    isGuest: { type: Boolean, default: false },
    lastLoginAt: { type: Date, default: null },
    dailyLoginStreak: { type: Number, default: 0 },
    lastDailyClaimAt: { type: Date, default: null },
    notificationPreferences: {
      emailMatchInvites: { type: Boolean, default: true },
      emailTournaments: { type: Boolean, default: true },
      emailSecurity: { type: Boolean, default: true },
    },
    privacySettings: {
      allowFriendRequests: { type: Boolean, default: true },
      showOnlineStatus: { type: Boolean, default: true },
    },
  },
  { timestamps: true, collection: 'users' }
);

export const UserModel = mongoose.model<IUser>('User', userSchema);

export interface ISession extends Document {
  userId: mongoose.Types.ObjectId;
  refreshTokenHash: string;
  userAgent: string;
  ipAddress: string;
  revoked: boolean;
  expiresAt: Date;
  createdAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refreshTokenHash: { type: String, required: true, index: true },
    userAgent: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
    revoked: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true, collection: 'sessions' }
);

export const SessionModel = mongoose.model<ISession>('Session', sessionSchema);

export interface ITokenRecord extends Document {
  userId: mongoose.Types.ObjectId;
  tokenHash: string;
  used: boolean;
  expiresAt: Date;
}

const verificationTokenSchema = new Schema<ITokenRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    used: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true, collection: 'verification_tokens' }
);

export const VerificationTokenModel = mongoose.model<ITokenRecord>(
  'VerificationToken',
  verificationTokenSchema
);

const passwordResetTokenSchema = new Schema<ITokenRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    used: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true, collection: 'password_reset_tokens' }
);

export const PasswordResetTokenModel = mongoose.model<ITokenRecord>(
  'PasswordResetToken',
  passwordResetTokenSchema
);

