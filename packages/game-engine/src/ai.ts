import crypto from 'node:crypto';
import { STAT_DEFINITIONS } from '@wicket-royale/game-config';
import type {
  AIDifficulty,
  CricketCardDTO,
  StatKey,
} from '@wicket-royale/shared-types';
import { getSelectableStatsForCard, getStatNumericValue } from './engine.js';

export interface AIDecisionContext {
  difficulty: AIDifficulty;
  aiCard: CricketCardDTO;
  eligiblePool: CricketCardDTO[];
  revealedCardIds: string[];
  aiRemainingDeck: CricketCardDTO[];
  blockedStat?: StatKey | null;
}

/**
 * Pure rule-based + statistical AI decision engine.
 * Never inspects the human opponent's hidden card.
 */
export function chooseAIAttribute(ctx: AIDecisionContext): StatKey {
  const selectable = getSelectableStatsForCard(ctx.aiCard, ctx.blockedStat ?? null);
  if (selectable.length === 0) {
    return 'matches';
  }

  if (ctx.difficulty === 'EASY') {
    return selectable[crypto.randomInt(0, selectable.length)];
  }

  const scored = selectable.map((stat) => {
    const winProb = estimateWinProbability(
      ctx.aiCard,
      stat,
      ctx.eligiblePool,
      ctx.difficulty === 'HARD' || ctx.difficulty === 'EXPERT'
        ? ctx.revealedCardIds
        : [],
      ctx.difficulty === 'EXPERT' ? ctx.aiRemainingDeck : []
    );
    return { stat, winProb };
  });

  scored.sort((a, b) => b.winProb - a.winProb);

  if (ctx.difficulty === 'MEDIUM') {
    // 75% pick from top 2, 25% suboptimal
    if (crypto.randomInt(0, 100) < 75) {
      const topN = scored.slice(0, Math.min(2, scored.length));
      return topN[crypto.randomInt(0, topN.length)].stat;
    }
    return scored[crypto.randomInt(0, scored.length)].stat;
  }

  if (ctx.difficulty === 'HARD') {
    // 85% best expected win probability, 15% second best
    if (scored.length > 1 && crypto.randomInt(0, 100) < 15) {
      return scored[1].stat;
    }
    return scored[0].stat;
  }

  // EXPERT: pick highest expected win probability; if top 2 are within 0.03, mix slightly
  if (scored.length > 1 && scored[0].winProb - scored[1].winProb <= 0.03) {
    return scored[crypto.randomInt(0, 2)].stat;
  }
  return scored[0].stat;
}

function estimateWinProbability(
  aiCard: CricketCardDTO,
  stat: StatKey,
  eligiblePool: CricketCardDTO[],
  revealedCardIds: string[],
  aiDeck: CricketCardDTO[]
): number {
  const aiVal = getStatNumericValue(aiCard, stat);
  if (aiVal === null) return 0;

  const def = STAT_DEFINITIONS[stat];
  const excludeIds = new Set<string>([
    aiCard.id,
    ...revealedCardIds,
    ...aiDeck.map((c) => c.id),
  ]);

  const candidates = eligiblePool.filter((c) => !excludeIds.has(c.id));
  const pool = candidates.length > 0 ? candidates : eligiblePool;

  let wins = 0;
  let validComparisons = 0;

  for (const opp of pool) {
    const oppVal = getStatNumericValue(opp, stat);
    if (oppVal === null) {
      // Null on opponent results in void (neutral 0.45 weight)
      wins += 0.45;
      validComparisons += 1;
      continue;
    }
    validComparisons += 1;
    if (def.direction === 'HIGH') {
      if (aiVal > oppVal) wins += 1;
      else if (aiVal === oppVal) wins += 0.5;
    } else {
      if (aiVal < oppVal) wins += 1;
      else if (aiVal === oppVal) wins += 0.5;
    }
  }

  return validComparisons > 0 ? wins / validComparisons : 0.5;
}

export function generateTutorialHint(
  card: CricketCardDTO,
  roundNumber: number
): string {
  const selectable = getSelectableStatsForCard(card);
  if (selectable.length === 0) {
    return 'Select any available statistic on your card to begin the round.';
  }
  const best = selectable.reduce((prev, curr) => {
    const defCurr = STAT_DEFINITIONS[curr];
    const valCurr = getStatNumericValue(card, curr) ?? 0;
    const defPrev = STAT_DEFINITIONS[prev];
    const valPrev = getStatNumericValue(card, prev) ?? 0;
    // Simple heuristic for tutorial guidance
    if (curr === 'bowlingEconomy' && valCurr > 0 && valCurr < 7.0) return curr;
    if (curr === 'battingStrikeRate' && valCurr > 135) return curr;
    if (curr === 'wickets' && valCurr > 150) return curr;
    if (defCurr.direction === 'HIGH' && defPrev.direction === 'HIGH' && valCurr > valPrev) {
      return curr;
    }
    return prev;
  }, selectable[0]);

  const def = STAT_DEFINITIONS[best];
  const dirLabel = def.direction === 'HIGH' ? '▲ Higher Wins' : '▼ Lower Wins';
  return `Tutorial Tip (Round ${roundNumber}): ${card.displayName} is strong in ${def.label} (${dirLabel}). Click a stat row and press Confirm Selection.`;
}

