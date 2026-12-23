import type {
  CardRarity,
  CardStatsSnapshot,
  CricketFormat,
  LevelMilestone,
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
  {
    name: 'Gully League',
    slug: 'gully-league',
    minRating: 0,
    maxRating: 499,
    badgeColor: '#CD7F32',
    badgeImage: '/images/ranks/gully-league.png',
    fallbackIcon: 'sports_cricket',
    description: 'Starter tier; bronze cricket bat & street pitch aesthetic.',
  },
  {
    name: 'Club Circuit',
    slug: 'club-circuit',
    minRating: 500,
    maxRating: 999,
    badgeColor: '#94A3B8',
    badgeImage: '/images/ranks/club-circuit.png',
    fallbackIcon: 'sports_baseball',
    description: 'Local club badge; silver cricket ball aesthetic.',
  },
  {
    name: 'District Shield',
    slug: 'district-shield',
    minRating: 1000,
    maxRating: 1499,
    badgeColor: '#B8860B',
    badgeImage: '/images/ranks/district-shield.png',
    fallbackIcon: 'shield',
    description: 'District tournament shield; golden cricket wickets.',
  },
  {
    name: 'First Class',
    slug: 'first-class',
    minRating: 1500,
    maxRating: 1999,
    badgeColor: '#DC2626',
    badgeImage: '/images/ranks/first-class.png',
    fallbackIcon: 'military_tech',
    description: 'Red cherry leather & laurel crest; elite domestic cricket.',
  },
  {
    name: 'Franchise Premier',
    slug: 'franchise-premier',
    minRating: 2000,
    maxRating: 2499,
    badgeColor: '#7C3AED',
    badgeImage: '/images/ranks/franchise-premier.png',
    fallbackIcon: 'stadium',
    description: 'Modern T20 franchise stadium & star emblem.',
  },
  {
    name: 'International Cap',
    slug: 'international-cap',
    minRating: 2500,
    maxRating: 4999,
    badgeColor: '#0284C7',
    badgeImage: '/images/ranks/international-cap.png',
    fallbackIcon: 'public',
    description: 'National team cap, globe, and golden wreath.',
  },
  {
    name: 'Legends',
    slug: 'legends',
    minRating: 5000,
    maxRating: null,
    badgeColor: '#B8860B',
    badgeImage: '/images/ranks/legends.png',
    fallbackIcon: 'emoji_events',
    description: 'Mythic platinum-gold trophy with winged cricket ball.',
  },
];

export const LEVEL_MILESTONES: LevelMilestone[] = [
  { level: 2, xpRequired: 100, rewardCoins: 100, rewardLabel: '100 Coins' },
  { level: 3, xpRequired: 300, rewardCoins: 100, rewardLabel: '100 Coins' },
  { level: 4, xpRequired: 600, rewardCoins: 150, rewardCardRarity: 'RARE', rewardLabel: '150 Coins + 1x Rare Card' },
  { level: 5, xpRequired: 1000, rewardCoins: 150, rewardPackSlug: 'starter-pack', rewardLabel: '150 Coins + 1x Card Pack' },
  { level: 6, xpRequired: 1500, rewardCoins: 150, rewardLabel: '150 Coins' },
  { level: 7, xpRequired: 2100, rewardCoins: 150, rewardLabel: '150 Coins' },
  { level: 8, xpRequired: 2800, rewardCoins: 200, rewardCardRarity: 'RARE', rewardLabel: '200 Coins + 1x Rare Card' },
  { level: 9, xpRequired: 3600, rewardCoins: 200, rewardCardRarity: 'EPIC', rewardLabel: '200 Coins + 1x Epic Card' },
  { level: 10, xpRequired: 4500, rewardCoins: 250, rewardCardRarity: 'EPIC', rewardLabel: '250 Coins + 1x Epic Card' },
];

export function getXpThresholdForLevel(level: number): number {
  if (level <= 1) return 0;
  const preset = LEVEL_MILESTONES.find((m) => m.level === level);
  if (preset) return preset.xpRequired;
  // Standard triangular XP multiplier scaling past Level 10
  return 50 * level * (level - 1);
}

export function getMilestoneForLevel(level: number): LevelMilestone {
  const preset = LEVEL_MILESTONES.find((m) => m.level === level);
  if (preset) return preset;
  return {
    level,
    xpRequired: getXpThresholdForLevel(level),
    rewardCoins: 250,
    rewardCardRarity: level % 2 === 0 ? 'EPIC' : 'RARE',
    rewardLabel: `250 Coins + 1x ${level % 2 === 0 ? 'Epic' : 'Rare'} Card`,
  };
}

export function getLevelProgressFromXp(xp: number): {
  level: number;
  currentXp: number;
  prevLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  nextMilestone: LevelMilestone;
} {
  let level = 1;
  while (xp >= getXpThresholdForLevel(level + 1)) {
    level += 1;
  }
  const prevLevelXp = getXpThresholdForLevel(level);
  const nextLevelXp = getXpThresholdForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - prevLevelXp);
  const progressPercent = Math.min(100, Math.max(0, Math.round(((xp - prevLevelXp) / span) * 100)));
  return {
    level,
    currentXp: xp,
    prevLevelXp,
    nextLevelXp,
    progressPercent,
    nextMilestone: getMilestoneForLevel(level + 1),
  };
}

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

/**
 * Computes Ranked Trophy delta from the difference in cards left between
 * winner and loser:
 *   winnerDelta = (winnerCardsLeft - loserCardsLeft) * 5
 *   loserDelta  = -Math.floor(winnerDelta / 2)
 */
export function calculateCardDiffRankDelta(
  winnerCardsLeft: number,
  loserCardsLeft: number,
  isDraw = false
): { winnerDelta: number; loserDelta: number; cardDiff: number } {
  if (isDraw) {
    return { winnerDelta: 0, loserDelta: 0, cardDiff: 0 };
  }
  const cardDiff = Math.max(0, winnerCardsLeft - loserCardsLeft);
  const winnerDelta = cardDiff * 5;
  const loserDelta = -Math.floor(winnerDelta / 2);
  return { winnerDelta, loserDelta, cardDiff };
}

const STAT_CLASH_COMMENTARY: Record<string, { win: string; lose: string }> = {
  battingAverage: {
    win: 'You hit sixes! Superior batting average!',
    lose: 'Opponent hit a six against you!',
  },
  wickets: {
    win: 'Clean bowled! You bowled your opponent out!',
    lose: 'Bowled by opponent’s lethal spell!',
  },
  matches: {
    win: 'You had far more experience on the pitch!',
    lose: 'Opponent’s match experience outplayed you!',
  },
  bowlingAverage: {
    win: 'Deadly precision! Your bowling average dominated!',
    lose: 'Opponent’s sharp bowling average beat you!',
  },
  bowlingEconomy: {
    win: 'Tight spell! You choked the opponent’s run rate!',
    lose: 'Opponent’s tight economy tied you down!',
  },
  bowlingStrikeRate: {
    win: 'Strike bowler! You broke through their defense!',
    lose: 'Opponent struck early and broke your partnership!',
  },
  fiveWicketHauls: {
    win: 'Fifer! You tore through the batting lineup!',
    lose: 'Opponent’s five-wicket haul shattered your innings!',
  },
  battingStrikeRate: {
    win: 'Blistering strike rate! You smashed boundaries everywhere!',
    lose: 'Opponent’s explosive strike rate overwhelmed you!',
  },
  runs: {
    win: 'Run machine! You piled on a massive total!',
    lose: 'Opponent outscored you with a mountain of runs!',
  },
  highestScore: {
    win: 'Career-best knock! You towered over the opposition!',
    lose: 'Opponent’s massive high score eclipsed yours!',
  },
  centuries: {
    win: 'Raised the bat! Century dominance!',
    lose: 'Opponent’s hundred-making pedigree took the round!',
  },
  halfCenturies: {
    win: 'Consistent fifty-maker! You anchored the innings!',
    lose: 'Opponent’s half-century consistency won the clash!',
  },
  fours: {
    win: 'Cracking cover drives! You peppered the boundary!',
    lose: 'Opponent found the boundary ropes too often!',
  },
  sixes: {
    win: 'Out of the stadium! Maximums rained down!',
    lose: 'Opponent launched sixes into the stands against you!',
  },
  innings: {
    win: 'Seasoned campaigner! More innings under your belt!',
    lose: 'Opponent’s extra innings experience edged you out!',
  },
  catches: {
    win: 'Safe hands! Screamer of a catch!',
    lose: 'Caught out by opponent’s sharp fielding!',
  },
  stumpings: {
    win: 'Lightning-fast glovework! Stumped!',
    lose: 'Outfoxed and stumped by opponent!',
  },
};

export function getStatClashCommentary(statKey: StatKey, didWin: boolean): string {
  const entry = STAT_CLASH_COMMENTARY[statKey];
  if (entry) {
    return didWin ? entry.win : entry.lose;
  }
  return didWin
    ? 'Outclassed the opponent on this stat!'
    : 'Opponent edged you out on this stat!';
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


/** Pacing of a match, shared by server and clients. */
export const MATCH_TIMING = {
  /** Both cards and the result stay on screen this long before the next turn starts. */
  ROUND_REVEAL_MS: 3000,
  /** A bot "thinks" this long after its turn starts. */
  BOT_THINK_MS: 1500,
  /** Round 1 starts by itself this long after the toss. Against a bot, the player can start sooner. */
  TOSS_RESULT_MS: 8000,
  /** Allowance for a choice sent just before the timer ran out. */
  LATE_CHOICE_GRACE_MS: 1500,
} as const;
