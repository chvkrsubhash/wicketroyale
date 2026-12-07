import type {
  CardRarity,
  CardStatsSnapshot,
  CricketFormat,
  MatchRulesConfig,
  PlayerRole,
  RankTierInfo,
  StatDefinition,
  StatKey,
} from '@wicket-royale/shared-types';

export const STAT_DEFINITIONS: Record<StatKey, StatDefinition> = {
  battingStrikeRate: {
    key: 'battingStrikeRate',
    label: 'Strike Rate',
    shortLabel: 'SR',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 1,
    minMatchesThreshold: 5,
    category: 'BATTING',
  },
  battingAverage: {
    key: 'battingAverage',
    label: 'Batting Average',
    shortLabel: 'Bat Avg',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 1,
    minMatchesThreshold: 5,
    category: 'BATTING',
  },
  runs: {
    key: 'runs',
    label: 'Total Runs',
    shortLabel: 'Runs',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BATTING',
  },
  highestScore: {
    key: 'highestScore',
    label: 'Highest Score',
    shortLabel: 'HS',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BATTING',
  },
  centuries: {
    key: 'centuries',
    label: 'Centuries',
    shortLabel: '100s',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BATTING',
  },
  halfCenturies: {
    key: 'halfCenturies',
    label: 'Half-Centuries',
    shortLabel: '50s',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BATTING',
  },
  fours: {
    key: 'fours',
    label: 'Fours',
    shortLabel: '4s',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BATTING',
  },
  sixes: {
    key: 'sixes',
    label: 'Sixes',
    shortLabel: '6s',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BATTING',
  },
  matches: {
    key: 'matches',
    label: 'Matches Played',
    shortLabel: 'Mat',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'GENERAL',
  },
  innings: {
    key: 'innings',
    label: 'Innings',
    shortLabel: 'Inn',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BATTING',
  },
  wickets: {
    key: 'wickets',
    label: 'Wickets',
    shortLabel: 'Wkts',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BOWLING',
  },
  bowlingEconomy: {
    key: 'bowlingEconomy',
    label: 'Bowling Economy',
    shortLabel: 'Econ',
    direction: 'LOW',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 2,
    minMatchesThreshold: 5,
    category: 'BOWLING',
  },
  bowlingAverage: {
    key: 'bowlingAverage',
    label: 'Bowling Average',
    shortLabel: 'Bowl Avg',
    direction: 'LOW',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 1,
    minMatchesThreshold: 5,
    category: 'BOWLING',
  },
  bowlingStrikeRate: {
    key: 'bowlingStrikeRate',
    label: 'Bowling Strike Rate',
    shortLabel: 'Bowl SR',
    direction: 'LOW',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 1,
    minMatchesThreshold: 5,
    category: 'BOWLING',
  },
  fiveWicketHauls: {
    key: 'fiveWicketHauls',
    label: '5-Wicket Hauls',
    shortLabel: '5W',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'BOWLING',
  },
  catches: {
    key: 'catches',
    label: 'Catches',
    shortLabel: 'Ct',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'FIELDING',
  },
  stumpings: {
    key: 'stumpings',
    label: 'Stumpings',
    shortLabel: 'St',
    direction: 'HIGH',
    applicableFormats: ['TEST', 'ODI', 'T20I'],
    precision: 0,
    category: 'FIELDING',
  },
};

export const ARENA_SELECTABLE_STATS: StatKey[] = [
  'battingStrikeRate',
  'battingAverage',
  'runs',
  'highestScore',
  'matches',
  'wickets',
  'bowlingEconomy',
  'bowlingAverage',
  'catches',
];

export const RANK_TIERS: RankTierInfo[] = [
  { name: 'Rookie', minRating: 0, maxRating: 799, badgeColor: '#94A3B8' },
  { name: 'Challenger', minRating: 800, maxRating: 999, badgeColor: '#22C55E' },
  { name: 'Professional', minRating: 1000, maxRating: 1199, badgeColor: '#3B82F6' },
  { name: 'Elite', minRating: 1200, maxRating: 1399, badgeColor: '#A855F7' },
  { name: 'Champion', minRating: 1400, maxRating: 1599, badgeColor: '#F59E0B' },
  { name: 'Legend', minRating: 1600, maxRating: 1799, badgeColor: '#EC4899' },
  { name: 'Royal', minRating: 1800, maxRating: null, badgeColor: '#D4AF37' },
];

export const DEFAULT_RATING = 1000;
export const DEFAULT_K_FACTOR = 32;

export function getRankTierForRating(rating: number): RankTierInfo {
  const tier = RANK_TIERS.find(
    (t) => rating >= t.minRating && (t.maxRating === null || rating <= t.maxRating)
  );
  return tier ?? RANK_TIERS[0];
}

export function calculateEloDelta(
  playerRating: number,
  opponentRating: number,
  actualScore: 1 | 0.5 | 0,
  kFactor: number = DEFAULT_K_FACTOR
): { newRating: number; delta: number; expectedScore: number } {
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const rawNew = playerRating + kFactor * (actualScore - expectedScore);
  const newRating = Math.max(100, Math.round(rawNew));
  return {
    newRating,
    delta: newRating - playerRating,
    expectedScore: Number(expectedScore.toFixed(4)),
  };
}

export const RARITY_RATING_WEIGHTS: Record<CardRarity, number> = {
  COMMON: 1,
  RARE: 2,
  EPIC: 4,
  LEGENDARY: 6,
  MYTHIC: 8,
};

export function getMatchDurationSecondsForDeckSize(deckSize: number): number {
  if (deckSize <= 5) return 120; // 2 mins
  if (deckSize <= 10) return 180; // 3 mins
  if (deckSize <= 15) return 300; // 5 mins
  if (deckSize <= 20) return 360; // 6 mins
  return 600; // 10 mins for 50-50
}

export function calculateRarityScore(cards: { rarity: CardRarity }[]): {
  score: number;
  breakdown: Record<CardRarity, number>;
} {
  const breakdown: Record<CardRarity, number> = {
    COMMON: 0,
    RARE: 0,
    EPIC: 0,
    LEGENDARY: 0,
    MYTHIC: 0,
  };
  let score = 0;
  for (const c of cards) {
    breakdown[c.rarity] = (breakdown[c.rarity] ?? 0) + 1;
    score += RARITY_RATING_WEIGHTS[c.rarity] ?? 1;
  }
  return { score, breakdown };
}

/**
 * Computes symmetric rating change based on cards left/won by rarity
 * (Common, Rare, Epic, Legendary, Mythic).
 * If the difference is negative, converts it to positive via Math.abs,
 * adding that positive amount to the winner and deducting the same from the loser.
 */
export function calculateRarityMatchRatingDelta(
  winnerCards: { rarity: CardRarity }[],
  loserCards: { rarity: CardRarity }[],
  isDraw = false
): { winnerDelta: number; loserDelta: number; winnerScore: number; loserScore: number } {
  const w = calculateRarityScore(winnerCards);
  const l = calculateRarityScore(loserCards);
  if (isDraw) {
    return { winnerDelta: 0, loserDelta: 0, winnerScore: w.score, loserScore: l.score };
  }
  const diff = w.score - l.score;
  const magnitude = Math.max(5, Math.abs(diff));
  return {
    winnerDelta: magnitude,
    loserDelta: -magnitude,
    winnerScore: w.score,
    loserScore: l.score,
  };
}

export const DEFAULT_MATCH_RULES: Record<CricketFormat, MatchRulesConfig> = {
  T20I: {
    deckSize: 10,
    format: 'T20I',
    turnTimerSeconds: 20,
    maxRounds: 60,
    maxDurationSeconds: 180,
    disconnectGraceSeconds: 30,
    tieRule: 'KEEP_ACTIVE_PLAYER',
    missingStatRule: 'VOID_AND_RETURN_ALTERNATE',
    allowNullSelection: false,
  },
  ODI: {
    deckSize: 15,
    format: 'ODI',
    turnTimerSeconds: 25,
    maxRounds: 80,
    maxDurationSeconds: 300,
    disconnectGraceSeconds: 30,
    tieRule: 'KEEP_ACTIVE_PLAYER',
    missingStatRule: 'VOID_AND_RETURN_ALTERNATE',
    allowNullSelection: false,
  },
  TEST: {
    deckSize: 15,
    format: 'TEST',
    turnTimerSeconds: 30,
    maxRounds: 100,
    maxDurationSeconds: 300,
    disconnectGraceSeconds: 30,
    tieRule: 'KEEP_ACTIVE_PLAYER',
    missingStatRule: 'VOID_AND_RETURN_ALTERNATE',
    allowNullSelection: false,
  },
};

export const DEFAULT_PACK_PROBABILITIES: Record<CardRarity, number> = {
  COMMON: 50,
  RARE: 25,
  EPIC: 15,
  LEGENDARY: 8,
  MYTHIC: 2,
};

export function computeOverallRating(
  stats: CardStatsSnapshot,
  role: PlayerRole,
  format: CricketFormat
): number {
  const matches = stats.matches ?? 0;
  // Minimum participation dampening to prevent small sample sizes from dominating
  const sampleFactor =
    format === 'TEST'
      ? Math.min(1, 0.72 + (Math.min(matches, 25) / 25) * 0.28)
      : format === 'ODI'
      ? Math.min(1, 0.72 + (Math.min(matches, 30) / 30) * 0.28)
      : Math.min(1, 0.72 + (Math.min(matches, 20) / 20) * 0.28);

  const batAvg = Math.min(stats.battingAverage ?? 0, 65) / 65;
  const batSrCap = format === 'T20I' ? 170 : format === 'ODI' ? 120 : 75;
  const batSr = Math.min(stats.battingStrikeRate ?? 0, batSrCap) / batSrCap;
  const runsCap = format === 'T20I' ? 4500 : format === 'ODI' ? 12000 : 11000;
  const runsScore = Math.min(stats.runs ?? 0, runsCap) / runsCap;

  const wktCap = format === 'T20I' ? 160 : format === 'ODI' ? 350 : 500;
  const wktScore = Math.min(stats.wickets ?? 0, wktCap) / wktCap;
  const econTarget = format === 'T20I' ? 6.0 : format === 'ODI' ? 4.5 : 2.6;
  const bowlEconScore =
    stats.bowlingEconomy && stats.bowlingEconomy > 0
      ? Math.min(econTarget / stats.bowlingEconomy, 1.1)
      : 0;

  const catchesScore = Math.min(stats.catches ?? 0, 150) / 150;

  let raw = 60;
  if (role === 'BATSMAN' || role === 'WICKETKEEPER') {
    raw = 58 + (batAvg * 18 + batSr * 12 + runsScore * 10 + catchesScore * 4);
  } else if (role === 'BOWLER') {
    raw = 58 + (wktScore * 20 + bowlEconScore * 16 + catchesScore * 4);
  } else {
    raw = 60 + (batAvg * 10 + batSr * 6 + wktScore * 12 + bowlEconScore * 10 + catchesScore * 3);
  }

  return Math.max(55, Math.min(99, Math.round(raw * sampleFactor)));
}

export const REWARD_CONFIG = {
  PRACTICE_WIN_COINS: 40,
  PRACTICE_LOSS_COINS: 15,
  QUICK_PLAY_WIN_COINS: 80,
  QUICK_PLAY_LOSS_COINS: 30,
  RANKED_WIN_COINS: 150,
  RANKED_LOSS_COINS: 45,
  DRAW_COINS: 50,
  DAILY_LOGIN_COINS: 100,
  XP_PER_WIN: 120,
  XP_PER_LOSS: 45,
  XP_PER_DRAW: 75,
};

