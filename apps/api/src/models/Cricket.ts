import mongoose, { Schema, type Document } from 'mongoose';
import type {
  CardEdition,
  CardRarity,
  CardStatsSnapshot,
  CompetitionCategory,
  CricketFormat,
  PlayerRole,
} from '@wicket-royale/shared-types';

export interface ICountry extends Document {
  name: string;
  code: string;
  region: string;
  iccFullMember: boolean;
  active: boolean;
}

const countrySchema = new Schema<ICountry>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    region: { type: String, default: 'International' },
    iccFullMember: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'countries' }
);
export const CountryModel = mongoose.model<ICountry>('Country', countrySchema);

export interface ICricketPlayer extends Document {
  playerCode: string;
  externalSource: string | null;
  externalPlayerId: string | null;
  fullName: string;
  displayName: string;
  country: string;
  countryCode: string;
  competitionCategory: CompetitionCategory;
  imageUrl: string;
  imageSource: string;
  imageLicense: string;
  imageAttribution: string;
  dateOfBirth: string | null;
  role: PlayerRole;
  battingStyle: string;
  bowlingStyle: string | null;
  internationalDebutDate: string | null;
  careerStartYear: number | null;
  careerEndYear: number | null;
  active: boolean;
  biography: string;
  statsSource: string;
  statsSourceUrl: string;
  statsSnapshotDate: Date;
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'FICTIONAL';
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const cricketPlayerSchema = new Schema<ICricketPlayer>(
  {
    playerCode: { type: String, required: true, unique: true, trim: true, index: true },
    externalSource: { type: String, default: null },
    externalPlayerId: { type: String, default: null },
    fullName: { type: String, required: true, trim: true, index: true },
    displayName: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    countryCode: { type: String, required: true, uppercase: true, trim: true, index: true },
    competitionCategory: {
      type: String,
      enum: ['MENS', 'WOMENS'],
      default: 'MENS',
      index: true,
    },
    imageUrl: { type: String, default: '/images/default-player.svg' },
    imageSource: { type: String, default: 'Internal Silhouette' },
    imageLicense: { type: String, default: 'Internal Placeholder SVG' },
    imageAttribution: { type: String, default: 'Wicket Royale' },
    dateOfBirth: { type: String, default: null },
    role: {
      type: String,
      enum: ['BATSMAN', 'BOWLER', 'ALL_ROUNDER', 'WICKETKEEPER'],
      required: true,
      index: true,
    },
    battingStyle: { type: String, default: 'Right-hand bat' },
    bowlingStyle: { type: String, default: null },
    internationalDebutDate: { type: String, default: null },
    careerStartYear: { type: Number, default: null },
    careerEndYear: { type: Number, default: null },
    active: { type: Boolean, default: true, index: true },
    biography: { type: String, default: '' },
    statsSource: { type: String, default: 'Wikipedia / CC-BY-SA 4.0' },
    statsSourceUrl: { type: String, default: '' },
    statsSnapshotDate: { type: Date, default: () => new Date() },
    verificationStatus: {
      type: String,
      enum: ['UNVERIFIED', 'VERIFIED', 'FICTIONAL'],
      default: 'VERIFIED',
      index: true,
    },
    archived: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, collection: 'cricket_players' }
);
cricketPlayerSchema.index(
  { externalSource: 1, externalPlayerId: 1 },
  { unique: true, sparse: true }
);

export const CricketPlayerModel = mongoose.model<ICricketPlayer>(
  'CricketPlayer',
  cricketPlayerSchema
);

const statsSnapshotSubSchema = new Schema<CardStatsSnapshot>(
  {
    matches: { type: Number, default: null },
    innings: { type: Number, default: null },
    notOuts: { type: Number, default: null },
    runs: { type: Number, default: null },
    highestScore: { type: Number, default: null },
    highestScoreNotOut: { type: Boolean, default: false },
    battingAverage: { type: Number, default: null },
    ballsFaced: { type: Number, default: null },
    battingStrikeRate: { type: Number, default: null },
    centuries: { type: Number, default: null },
    halfCenturies: { type: Number, default: null },
    fours: { type: Number, default: null },
    sixes: { type: Number, default: null },
    bowlingInnings: { type: Number, default: null },
    ballsBowled: { type: Number, default: null },
    runsConceded: { type: Number, default: null },
    wickets: { type: Number, default: null },
    bestBowling: { type: String, default: null },
    bowlingAverage: { type: Number, default: null },
    bowlingEconomy: { type: Number, default: null },
    bowlingStrikeRate: { type: Number, default: null },
    fourWicketHauls: { type: Number, default: null },
    fiveWicketHauls: { type: Number, default: null },
    tenWicketHauls: { type: Number, default: null },
    catches: { type: Number, default: null },
    stumpings: { type: Number, default: null },
    runOuts: { type: Number, default: null },
  },
  { _id: false }
);

export interface IPlayerStatistics extends Document {
  playerId: mongoose.Types.ObjectId;
  format: CricketFormat | 'FRANCHISE';
  competitionName: string;
  stats: CardStatsSnapshot;
  sourceName: string;
  sourceUrl: string;
  snapshotDate: Date;
  verified: boolean;
}

const playerStatisticsSchema = new Schema<IPlayerStatistics>(
  {
    playerId: { type: Schema.Types.ObjectId, ref: 'CricketPlayer', required: true, index: true },
    format: { type: String, enum: ['TEST', 'ODI', 'T20I', 'FRANCHISE'], required: true },
    competitionName: { type: String, default: 'International' },
    stats: { type: statsSnapshotSubSchema, required: true },
    sourceName: { type: String, default: 'Wikipedia / CC-BY-SA 4.0' },
    sourceUrl: { type: String, default: '' },
    snapshotDate: { type: Date, default: () => new Date() },
    verified: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'player_statistics' }
);
playerStatisticsSchema.index(
  { playerId: 1, format: 1, competitionName: 1 },
  { unique: true }
);
export const PlayerStatisticsModel = mongoose.model<IPlayerStatistics>(
  'PlayerStatistics',
  playerStatisticsSchema
);

export interface ICard extends Document {
  serialCode: string;
  playerId: mongoose.Types.ObjectId;
  cardName: string;
  edition: CardEdition;
  format: CricketFormat;
  rarity: CardRarity;
  overallRating: number;
  artworkUrl: string;
  stats: CardStatsSnapshot;
  releaseDate: Date;
  published: boolean;
  archived: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const cardSchema = new Schema<ICard>(
  {
    serialCode: { type: String, required: true, unique: true, trim: true, index: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'CricketPlayer', required: true, index: true },
    cardName: { type: String, required: true, trim: true },
    edition: {
      type: String,
      enum: ['ODI', 'TEST', 'T20', 'LEGENDS', 'CHAMPIONSHIP', 'SPECIAL'],
      required: true,
    },
    format: { type: String, enum: ['TEST', 'ODI', 'T20I'], required: true, index: true },
    rarity: {
      type: String,
      enum: ['COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'],
      required: true,
      index: true,
    },
    overallRating: { type: Number, required: true, min: 1, max: 99 },
    artworkUrl: { type: String, default: '/images/default-player.svg' },
    stats: { type: statsSnapshotSubSchema, required: true },
    releaseDate: { type: Date, default: () => new Date() },
    published: { type: Boolean, default: true, index: true },
    archived: { type: Boolean, default: false, index: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true, collection: 'cards' }
);
cardSchema.index({ playerId: 1, edition: 1, version: 1 }, { unique: true });

export const CardModel = mongoose.model<ICard>('Card', cardSchema);

const dataSourceSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    baseUrl: { type: String, required: true },
    license: { type: String, required: true },
    commercialUseAllowed: { type: Boolean, default: true },
    attributionText: { type: String, required: true },
    lastAttemptedAt: { type: Date, default: null },
    lastSuccessAt: { type: Date, default: null },
    updateCadence: { type: String, enum: ['MANUAL', 'WEEKLY', 'MONTHLY'], default: 'MONTHLY' },
  },
  { timestamps: true, collection: 'data_sources' }
);
export const DataSourceModel = mongoose.model('DataSource', dataSourceSchema);

const imageLicenseSchema = new Schema(
  {
    playerId: { type: Schema.Types.ObjectId, ref: 'CricketPlayer', required: true, index: true },
    imageUrl: { type: String, required: true },
    originalSourceUrl: { type: String, default: '' },
    creator: { type: String, default: 'Wikimedia Commons Contributor' },
    licenseType: { type: String, default: 'CC-BY-SA-4.0' },
    attribution: { type: String, default: '' },
    commercialAllowed: { type: Boolean, default: true },
    verifiedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true, collection: 'image_licenses' }
);
export const ImageLicenseModel = mongoose.model('ImageLicense', imageLicenseSchema);

const statisticsSnapshotSchema = new Schema(
  {
    sourceName: { type: String, required: true },
    totalPlayers: { type: Number, default: 0 },
    totalCards: { type: Number, default: 0 },
    snapshotDate: { type: Date, default: () => new Date() },
    notes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'statistics_snapshots' }
);
export const StatisticsSnapshotModel = mongoose.model(
  'StatisticsSnapshot',
  statisticsSnapshotSchema
);

export interface IImportJob {
  adminId: mongoose.Types.ObjectId;
  fileName: string;
  totalRows: number;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  rowErrors: { row: number; message: string }[];
  status: 'COMPLETED' | 'FAILED';
  createdAt: Date;
}

const importJobSchema = new Schema<IImportJob>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true },
    totalRows: { type: Number, default: 0 },
    insertedCount: { type: Number, default: 0 },
    updatedCount: { type: Number, default: 0 },
    skippedCount: { type: Number, default: 0 },
    errorCount: { type: Number, default: 0 },
    rowErrors: [{ row: Number, message: String }],
    status: { type: String, enum: ['COMPLETED', 'FAILED'], default: 'COMPLETED' },
  },
  { timestamps: true, collection: 'import_jobs' }
);

export const ImportJobModel = mongoose.model<IImportJob>('ImportJob', importJobSchema);
