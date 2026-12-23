export type UserRole = 'GUEST' | 'PLAYER' | 'ADMIN' | 'SUPER_ADMIN';

export type CricketFormat = 'TEST' | 'ODI' | 'T20I';
export type CompetitionCategory = 'MENS' | 'WOMENS';
export type PlayerRole = 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKETKEEPER';
export type CardRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
export type CardEdition =
  | 'ODI'
  | 'TEST'
  | 'T20'
  | 'LEGENDS'
  | 'CHAMPIONSHIP'
  | 'SPECIAL';

export type StatKey =
  | 'matches'
  | 'innings'
  | 'runs'
  | 'highestScore'
  | 'battingAverage'
  | 'battingStrikeRate'
  | 'centuries'
  | 'halfCenturies'
  | 'fours'
  | 'sixes'
  | 'wickets'
  | 'bowlingAverage'
  | 'bowlingEconomy'
  | 'bowlingStrikeRate'
  | 'fiveWicketHauls'
  | 'catches'
  | 'stumpings';

export type ComparisonDirection = 'HIGH' | 'LOW';

export interface StatDefinition {
  key: StatKey;
  label: string;
  shortLabel: string;
  direction: ComparisonDirection;
  applicableFormats: CricketFormat[];
  precision: number;
  minMatchesThreshold?: number;
  category: 'BATTING' | 'BOWLING' | 'FIELDING' | 'GENERAL';
}

export interface CardStatsSnapshot {
  matches: number | null;
  innings: number | null;
  notOuts: number | null;
  runs: number | null;
  highestScore: number | null;
  highestScoreNotOut?: boolean;
  battingAverage: number | null;
  ballsFaced: number | null;
  battingStrikeRate: number | null;
  centuries: number | null;
  halfCenturies: number | null;
  fours: number | null;
  sixes: number | null;
  bowlingInnings: number | null;
  ballsBowled: number | null;
  runsConceded: number | null;
  wickets: number | null;
  bestBowling: string | null;
  bowlingAverage: number | null;
  bowlingEconomy: number | null;
  bowlingStrikeRate: number | null;
  fourWicketHauls: number | null;
  fiveWicketHauls: number | null;
  tenWicketHauls: number | null;
  catches: number | null;
  stumpings: number | null;
  runOuts: number | null;
}

export interface CricketCardDTO {
  id: string;
  serialCode: string;
  playerId: string;
  playerName: string;
  displayName: string;
  country: string;
  countryCode: string;
  competitionCategory: CompetitionCategory;
  role: PlayerRole;
  era: string;
  active: boolean;
  cardName: string;
  edition: CardEdition;
  format: CricketFormat;
  rarity: CardRarity;
  overallRating: number;
  artworkUrl: string;
  imageLicense?: string;
  imageAttribution?: string;
  statsSource?: string;
  statsSnapshotDate?: string;
  stats: CardStatsSnapshot;
  published: boolean;
  version: number;
}

export type GameMode =
  | 'TUTORIAL'
  | 'PRACTICE'
  | 'QUICK_PLAY'
  | 'RANKED'
  | 'PRIVATE'
  | 'CUSTOM'
  | 'LEGENDS'
  | 'MODERN_ERA'
  | 'COUNTRY_VS_COUNTRY'
  | 'BATSMEN_BATTLE'
  | 'BOWLERS_BATTLE'
  | 'ALL_ROUNDERS_BATTLE'
  | 'WICKETKEEPERS_BATTLE'
  | 'WOMENS_BATTLE'
  | 'DAILY_CHALLENGE'
  | 'TOURNAMENT';

export type AIDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';

export type MatchLifecycleState =
  | 'CREATED'
  | 'WAITING_FOR_PLAYERS'
  | 'INITIALIZING'
  | 'DEALING_CARDS'
  | 'WAITING_FOR_SELECTION'
  | 'ATTRIBUTE_LOCKED'
  | 'REVEALING_CARDS'
  | 'RESOLVING_ROUND'
  | 'ROUND_COMPLETED'
  | 'PAUSED'
  | 'RECONNECTING'
  | 'MATCH_COMPLETED'
  | 'MATCH_CANCELLED';

export type MatchEndReason =
  | 'ALL_CARDS_COLLECTED'
  | 'SURRENDER'
  | 'DISCONNECT_TIMEOUT'
  | 'MAX_ROUNDS_REACHED'
  | 'MAX_DURATION_REACHED'
  | 'ADMIN_TERMINATED'
  | 'DRAW_AGREED';

export interface MatchRulesConfig {
  deckSize: 5 | 10 | 15 | 20;
  format: CricketFormat;
  turnTimerSeconds: number;
  maxRounds: number;
  maxDurationSeconds: number;
  disconnectGraceSeconds: number;
  tieRule: 'KEEP_ACTIVE_PLAYER' | 'ALTERNATE_PLAYER';
  missingStatRule: 'VOID_AND_RETURN_ALTERNATE' | 'VOID_AND_PRIZE_PILE';
  allowNullSelection: false;
}

export interface MatchParticipantInfo {
  userId: string;
  username: string;
  isAI: boolean;
  isGuest: boolean;
  rating: number;
  rankTier: string;
  connected: boolean;
  cardsRemaining: number;
  cardsWon: number;
  roundsWon: number;
}

export interface RoundResolutionDTO {
  roundId: string;
  roundNumber: number;
  activePlayerId: string;
  selectedStat: StatKey;
  direction: ComparisonDirection;
  player1Card: CricketCardDTO;
  player2Card: CricketCardDTO;
  player1Value: number | null;
  player2Value: number | null;
  outcome: 'PLAYER_1_WIN' | 'PLAYER_2_WIN' | 'TIE' | 'VOID';
  winnerId: string | null;
  prizePileCountAfter: number;
  cardsTransferred: number;
  timestamp: string;
}

export interface SanitizedMatchState {
  matchId: string;
  mode: GameMode;
  state: MatchLifecycleState;
  stateVersion: number;
  isPlayer1: boolean;
  rules: MatchRulesConfig;
  roundNumber: number;
  currentRoundId: string;
  activePlayerId: string;
  tossWinnerId: string;
  tossWinnerName: string;
  tossSide: 'HEADS' | 'TAILS';
  tossCompleted: boolean;
  blockedStat: StatKey | null;
  consecutiveStat: StatKey | null;
  consecutiveStatCount: number;
  turnStartedAt: number;
  turnDeadlineAt: number;
  matchDeadlineAt: number;
  /** Server clock when this state was produced, so clients can correct their own clock. */
  serverNow: number;
  prizePileCount: number;
  you: MatchParticipantInfo;
  opponent: MatchParticipantInfo;
  yourCurrentCard: CricketCardDTO | null;
  revealedOpponentCard: CricketCardDTO | null;
  lastRoundResult: RoundResolutionDTO | null;
  winnerId: string | null;
  endReason: MatchEndReason | null;
  recentLogs: string[];
  tutorialHint?: string;
}

export interface RankTierInfo {
  name: string;
  slug: string;
  minRating: number;
  maxRating: number | null;
  badgeColor: string;
  badgeImage: string;
  fallbackIcon: string;
  description: string;
}

export interface LevelMilestone {
  level: number;
  xpRequired: number;
  rewardCoins: number;
  rewardCardRarity?: CardRarity;
  rewardPackSlug?: string;
  rewardLabel: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: Record<string, unknown>;
  error?: {
    code: string;
    message: string;
    details?: unknown[];
  };
}

