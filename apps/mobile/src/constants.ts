export interface RankLeague {
  name: string;
  minRating: number;
  maxRating: number | null;
  icon: string;
  description: string;
}

export const RANK_LEAGUES: RankLeague[] = [
  { name: 'Gully League', minRating: 0, maxRating: 499, icon: '🏏', description: 'Starter street pitch tier' },
  { name: 'Club Circuit', minRating: 500, maxRating: 999, icon: '⚾', description: 'Local club competition' },
  { name: 'District Shield', minRating: 1000, maxRating: 1499, icon: '🛡️', description: 'District tournament shield' },
  { name: 'First Class', minRating: 1500, maxRating: 1999, icon: '🎖️', description: 'Elite domestic cricket' },
  { name: 'Franchise Premier', minRating: 2000, maxRating: 2499, icon: '🏟️', description: 'T20 franchise stadium' },
  { name: 'International Cap', minRating: 2500, maxRating: 4999, icon: '🧢', description: 'National team crest' },
  { name: 'Legends', minRating: 5000, maxRating: null, icon: '👑', description: 'Mythic apex trophy tier' },
];

export function getRankLeague(rating: number): RankLeague {
  return (
    RANK_LEAGUES.find(
      (t) => rating >= t.minRating && (t.maxRating === null || rating <= t.maxRating)
    ) ?? RANK_LEAGUES[0]
  );
}

export const ARENA_STATS: { key: string; label: string }[] = [
  { key: 'matches', label: 'Matches' },
  { key: 'runs', label: 'Runs' },
  { key: 'battingAverage', label: 'Bat Avg' },
  { key: 'battingStrikeRate', label: 'Bat SR' },
  { key: 'wickets', label: 'Wickets' },
  { key: 'bowlingAverage', label: 'Bowl Avg' },
  { key: 'bowlingEconomy', label: 'Economy' },
];

const COMMENTARY: Record<string, { win: string; lose: string }> = {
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
  runs: {
    win: 'Run machine! You piled on a massive total!',
    lose: 'Opponent outscored you with a mountain of runs!',
  },
  battingStrikeRate: {
    win: 'Blistering strike rate! Boundaries everywhere!',
    lose: 'Opponent’s strike rate overwhelmed you!',
  },
};

export function getClashCommentary(statKey: string, didWin: boolean): string {
  const entry = COMMENTARY[statKey];
  if (entry) return didWin ? entry.win : entry.lose;
  return didWin ? 'You won the stat clash!' : 'Opponent won this round!';
}

