import fs from 'node:fs/promises';
import path from 'node:path';
import { computeOverallRating } from '@wicket-royale/game-config';
import type {
  CardEdition,
  CardRarity,
  CardStatsSnapshot,
  CricketFormat,
} from '@wicket-royale/shared-types';
import { logger } from '../config/logger.js';
import {
  CardModel,
  CountryModel,
  CricketPlayerModel,
  DataSourceModel,
  ImageLicenseModel,
  PlayerStatisticsModel,
  StatisticsSnapshotModel,
} from '../models/Cricket.js';
import { CardPackModel } from '../models/Economy.js';
import { AchievementModel } from '../models/SocialAndOps.js';

interface VerifiedPlayerSeed {
  externalSource: string;
  externalPlayerId: string;
  wikipediaTitle: string;
  fullName: string;
  displayName: string;
  country: string;
  countryCode: string;
  competitionCategory: 'MENS' | 'WOMENS';
  role: 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKETKEEPER';
  battingStyle: string;
  bowlingStyle: string | null;
  dateOfBirth: string | null;
  careerStartYear: number | null;
  careerEndYear: number | null;
  active: boolean;
  imageUrl: string;
  imageSource: string;
  imageLicense: string;
  imageAttribution: string;
  statsSource: string;
  statsSourceUrl: string;
  statsSnapshotDate: string;
  formats: {
    TEST?: CardStatsSnapshot;
    ODI?: CardStatsSnapshot;
    T20I?: CardStatsSnapshot;
  };
}

const SUPPORTED_COUNTRIES = [
  { name: 'India', code: 'IND', iccFullMember: true },
  { name: 'Australia', code: 'AUS', iccFullMember: true },
  { name: 'England', code: 'ENG', iccFullMember: true },
  { name: 'New Zealand', code: 'NZ', iccFullMember: true },
  { name: 'South Africa', code: 'RSA', iccFullMember: true },
  { name: 'Sri Lanka', code: 'SL', iccFullMember: true },
  { name: 'Afghanistan', code: 'AFG', iccFullMember: true },
  { name: 'West Indies', code: 'WI', iccFullMember: true },
  { name: 'Zimbabwe', code: 'ZIM', iccFullMember: true },
  { name: 'Ireland', code: 'IRE', iccFullMember: true },
  { name: 'Netherlands', code: 'NED', iccFullMember: false },
  { name: 'Scotland', code: 'SCO', iccFullMember: false },
  { name: 'Nepal', code: 'NEP', iccFullMember: false },
  { name: 'United Arab Emirates', code: 'UAE', iccFullMember: false },
  { name: 'United States', code: 'USA', iccFullMember: false },
  { name: 'Canada', code: 'CAN', iccFullMember: false },
  { name: 'Namibia', code: 'NAM', iccFullMember: false },
  { name: 'Oman', code: 'OMA', iccFullMember: false },
  { name: 'Kenya', code: 'KEN', iccFullMember: false },
  { name: 'Vanuatu', code: 'VAN', iccFullMember: false },
  { name: 'Spain', code: 'ESP', iccFullMember: false },
  { name: 'Denmark', code: 'DEN', iccFullMember: false },
  { name: 'East Africa', code: 'EAF', iccFullMember: false },
];

function rarityFromRating(ovr: number, active: boolean): CardRarity {
  if (ovr >= 92) return 'MYTHIC';
  if (ovr >= 86 || (!active && ovr >= 83)) return 'LEGENDARY';
  if (ovr >= 78) return 'EPIC';
  if (ovr >= 70) return 'RARE';
  return 'COMMON';
}

function editionForPlayer(format: CricketFormat): CardEdition {
  if (format === 'T20I') return 'T20';
  return format;
}

async function loadVerifiedDataset(): Promise<VerifiedPlayerSeed[]> {
  const candidates = [
    path.resolve(process.cwd(), 'database/imports/real-players-verified.json'),
    path.resolve(process.cwd(), '../../database/imports/real-players-verified.json'),
  ];
  for (const p of candidates) {
    try {
      const raw = await fs.readFile(p, 'utf-8');
      return JSON.parse(raw) as VerifiedPlayerSeed[];
    } catch {
      // try next
    }
  }
  throw new Error('real-players-verified.json not found in database/imports/');
}

export async function seedRealPlayersAndCards(): Promise<{
  playersUpserted: number;
  cardsUpserted: number;
}> {
  for (const c of SUPPORTED_COUNTRIES) {
    await CountryModel.updateOne({ code: c.code }, { $set: c }, { upsert: true });
  }

  await DataSourceModel.updateOne(
    { name: 'Wikipedia Infobox / CC-BY-SA 4.0' },
    {
      $set: {
        name: 'Wikipedia Infobox / CC-BY-SA 4.0',
        baseUrl: 'https://en.wikipedia.org/w/api.php',
        license: 'CC-BY-SA-4.0',
        commercialUseAllowed: true,
        attributionText: 'Statistics sourced from Wikipedia contributors under CC-BY-SA 4.0.',
        lastSuccessAt: new Date(),
      },
    },
    { upsert: true }
  );

  const records = await loadVerifiedDataset();
  let playersUpserted = 0;
  let cardsUpserted = 0;

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const externalKey = { externalSource: rec.externalSource, externalPlayerId: rec.externalPlayerId };
    // Pakistan and Bangladesh players are not added. One that is already in the database, saved
    // earlier under a wrong country, still gets corrected so it stops appearing in new packs.
    const excluded = rec.countryCode === 'PAK' || rec.countryCode === 'BAN';
    const hasCards = Object.values(rec.formats).some((s) => s?.matches);
    if ((excluded || !hasCards) && !(await CricketPlayerModel.exists(externalKey))) continue;
    const playerCode = `WR-${rec.countryCode}-${rec.externalPlayerId}`;

    const playerDoc = await CricketPlayerModel.findOneAndUpdate(
      externalKey,
      {
        $set: {
          playerCode,
          externalSource: rec.externalSource,
          externalPlayerId: rec.externalPlayerId,
          fullName: rec.fullName,
          displayName: rec.displayName,
          country: rec.country,
          countryCode: rec.countryCode,
          competitionCategory: rec.competitionCategory,
          imageUrl: rec.imageUrl,
          imageSource: rec.imageSource,
          imageLicense: rec.imageLicense,
          imageAttribution: rec.imageAttribution,
          dateOfBirth: rec.dateOfBirth,
          role: rec.role,
          battingStyle: rec.battingStyle,
          bowlingStyle: rec.bowlingStyle,
          careerStartYear: rec.careerStartYear,
          careerEndYear: rec.careerEndYear,
          active: rec.active,
          biography: `${rec.fullName} (${rec.country}) — ${rec.role.toLowerCase().replace('_', ' ')} (${rec.competitionCategory === 'WOMENS' ? "Women's" : "Men's"} International Cricket).`,
          statsSource: rec.statsSource,
          statsSourceUrl: rec.statsSourceUrl,
          statsSnapshotDate: new Date(rec.statsSnapshotDate),
          verificationStatus: 'VERIFIED',
          archived: false,
        },
      },
      { new: true, upsert: true }
    );
    playersUpserted++;

    if (rec.imageUrl && !rec.imageUrl.startsWith('/images/')) {
      await ImageLicenseModel.updateOne(
        { playerId: playerDoc._id },
        {
          $set: {
            playerId: playerDoc._id,
            imageUrl: rec.imageUrl,
            originalSourceUrl: rec.imageSource,
            creator: rec.imageAttribution,
            licenseType: rec.imageLicense,
            attribution: rec.imageAttribution,
            commercialAllowed: true,
            verifiedAt: new Date(),
          },
        },
        { upsert: true }
      );
    }

    for (const fmt of ['TEST', 'ODI', 'T20I'] as const) {
      const stats = rec.formats[fmt];
      if (!stats || !stats.matches || stats.matches <= 0) continue;

      await PlayerStatisticsModel.updateOne(
        { playerId: playerDoc._id, format: fmt, competitionName: 'International' },
        {
          $set: {
            playerId: playerDoc._id,
            format: fmt,
            competitionName: 'International',
            stats,
            sourceName: rec.statsSource,
            sourceUrl: rec.statsSourceUrl,
            snapshotDate: new Date(rec.statsSnapshotDate),
            verified: true,
          },
        },
        { upsert: true }
      );

      const overallRating = computeOverallRating(stats, rec.role, fmt);
      const rarity = rarityFromRating(overallRating, rec.active);
      const edition = editionForPlayer(fmt);
      const serialCode = `#${rec.countryCode}-${rec.externalPlayerId}-${fmt}`;

      // Found by player and format, not serial code: the serial contains the country, so a corrected
      // country must update the card people already own instead of creating a second one.
      await CardModel.updateOne(
        { playerId: playerDoc._id, format: fmt, edition },
        {
          $set: {
            serialCode,
            playerId: playerDoc._id,
            cardName: `${rec.fullName} — ${fmt} Edition`,
            edition,
            format: fmt,
            rarity,
            overallRating,
            artworkUrl: rec.imageUrl,
            stats,
            published: true,
            archived: false,
            version: 1,
          },
        },
        { upsert: true }
      );
      cardsUpserted++;
    }
  }

  await StatisticsSnapshotModel.create({
    sourceName: 'Wikipedia Infobox / CC-BY-SA 4.0',
    totalPlayers: playersUpserted,
    totalCards: cardsUpserted,
    notes: 'Verified international real-world cricket player import',
  });

  return { playersUpserted, cardsUpserted };
}

export async function ensureSeeded(): Promise<void> {
  const realPlayersCount = await CricketPlayerModel.countDocuments({
    verificationStatus: 'VERIFIED',
    archived: false,
  });
  if (realPlayersCount < 100) {
    logger.info('Seeding verified real-world cricket players and cards...');
    const res = await seedRealPlayersAndCards();
    logger.info(res, 'Real-world cricket database seeded');
  }

  const packs = [
    {
      slug: 'starter-pack',
      name: 'Starter Pack',
      category: 'Standard',
      description: '5 real international cricket cards across Test, ODI, and T20I formats.',
      costCoins: 150,
      cardsPerPack: 5,
      probabilities: { COMMON: 55, RARE: 28, EPIC: 12, LEGENDARY: 4, MYTHIC: 1 },
    },
    {
      slug: 'championship-pack',
      name: 'Championship Pack',
      category: 'Premium',
      description: 'Higher odds for Epic, Legendary, and Mythic international stars.',
      costCoins: 400,
      cardsPerPack: 5,
      probabilities: { COMMON: 30, RARE: 35, EPIC: 22, LEGENDARY: 10, MYTHIC: 3 },
    },
    {
      slug: 'legends-pack',
      name: 'Legends Arena Pack',
      category: 'Legends',
      description: 'Focused on iconic era-defining Test and ODI legends.',
      costCoins: 500,
      cardsPerPack: 5,
      probabilities: { COMMON: 25, RARE: 35, EPIC: 25, LEGENDARY: 12, MYTHIC: 3 },
    },
    {
      slug: 't20-blitz-pack',
      name: 'T20I Blitz Pack',
      category: 'Format',
      description: '5 T20 International cards featuring explosive batters and wicket-takers.',
      costCoins: 250,
      cardsPerPack: 5,
      probabilities: { COMMON: 45, RARE: 30, EPIC: 16, LEGENDARY: 7, MYTHIC: 2 },
      filterFormat: 'T20I',
    },
  ];

  for (const pk of packs) {
    await CardPackModel.updateOne({ slug: pk.slug }, { $setOnInsert: pk }, { upsert: true });
  }

  const achievements = [
    { code: 'FIRST_VICTORY', title: 'First Victory', description: 'Win your first Wicket Royale match.', rewardCoins: 100, rewardXp: 100, targetCount: 1, category: 'MATCHES' },
    { code: 'RANKED_DEBUT', title: 'Ranked Contender', description: 'Win a Ranked Battle.', rewardCoins: 150, rewardXp: 150, targetCount: 1, category: 'RANKED' },
    { code: 'TEN_MATCHES', title: 'Seasoned Tactician', description: 'Complete 10 matches.', rewardCoins: 200, rewardXp: 200, targetCount: 10, category: 'MATCHES' },
    { code: 'STREAK_FIVE', title: 'Unstoppable Over', description: 'Win 5 matches in a row.', rewardCoins: 300, rewardXp: 250, targetCount: 5, category: 'STREAK' },
    { code: 'COLLECTOR_25', title: 'Squad Builder', description: 'Collect 25 unique cricket cards.', rewardCoins: 250, rewardXp: 200, targetCount: 25, category: 'COLLECTION' },
  ];

  for (const ach of achievements) {
    await AchievementModel.updateOne({ code: ach.code }, { $setOnInsert: ach }, { upsert: true });
  }
}
