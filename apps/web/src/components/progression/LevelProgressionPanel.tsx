'use client';

import { LEVEL_MILESTONES, getLevelProgressFromXp } from '@wicket-royale/game-config';

interface LevelProgressionPanelProps {
  xp: number;
  level: number;
  claimedLevelRewards?: number[];
  onClaimLevel?: (level: number) => void;
}

export function LevelProgressionPanel({
  xp,
  level,
  claimedLevelRewards = [],
  onClaimLevel,
}: LevelProgressionPanelProps) {
  const progress = getLevelProgressFromXp(xp);
  const displayLevel = Math.max(level, progress.level);

  return (
    <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 space-y-4">
      {/* Header: Level Badge, Total XP & Dynamic Progress Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-royal-gold/15 border-2 border-royal-gold shadow-sm">
            <div className="text-center leading-none">
              <span className="block text-[9px] font-bold uppercase text-royal-gold">LVL</span>
              <span className="text-lg font-black text-primary-text">{displayLevel}</span>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-black text-primary-text">Level Progression</h3>
            <p className="text-xs text-secondary-text">
              Total Earned XP: <span className="font-bold text-primary-text">{xp.toLocaleString()} XP</span>
            </p>
          </div>
        </div>

        <div className="sm:text-right">
          <div className="text-[11px] font-bold uppercase tracking-wider text-secondary-text">
            Next Level Target
          </div>
          <div className="text-sm font-black text-stadium-green">
            {progress.currentXp.toLocaleString()} / {progress.nextLevelXp.toLocaleString()} XP
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="h-3 w-full rounded-full bg-light-surface-container-high border border-light-outline-variant overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-stadium-green to-royal-gold transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(4, progress.progressPercent))}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] font-semibold text-secondary-text">
          <span>Level {displayLevel} ({progress.prevLevelXp.toLocaleString()} XP)</span>
          <span>{progress.progressPercent}%</span>
          <span>Level {displayLevel + 1} ({progress.nextLevelXp.toLocaleString()} XP)</span>
        </div>
      </div>

      {/* Horizontal Scrollable Milestone Track */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-secondary-text">
            Milestone Rewards Track
          </span>
          <span className="text-[10px] text-secondary-text">Scroll horizontally →</span>
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-2">
          {LEVEL_MILESTONES.map((m) => {
            const isUnlocked = displayLevel >= m.level;
            const isClaimed = claimedLevelRewards.includes(m.level);
            const isCurrentTarget = displayLevel + 1 === m.level;

            return (
              <div
                key={m.level}
                className={`min-w-[155px] shrink-0 rounded-lg border p-3 flex flex-col justify-between transition-colors ${
                  isClaimed
                    ? 'border-stadium-green bg-stadium-green/15'
                    : isUnlocked
                    ? 'border-royal-gold bg-royal-gold/15'
                    : isCurrentTarget
                    ? 'border-stadium-green bg-light-surface-container-low ring-1 ring-stadium-green/30'
                    : 'border-light-outline-variant bg-light-surface-container-high'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black text-primary-text">
                      Lvl {m.level - 1} → {m.level}
                    </span>
                    {isClaimed ? (
                      <span className="rounded bg-stadium-green/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-stadium-green">
                        Claimed
                      </span>
                    ) : isUnlocked ? (
                      <span className="rounded bg-royal-gold px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                        Ready
                      </span>
                    ) : isCurrentTarget ? (
                      <span className="rounded bg-stadium-green px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                        Next
                      </span>
                    ) : (
                      <span className="rounded bg-light-surface-container-high px-1.5 py-0.5 text-[9px] font-bold uppercase text-secondary-text">
                        Locked
                      </span>
                    )}
                  </div>

                  <div className="mt-1 text-[10px] font-semibold text-secondary-text">
                    {m.xpRequired.toLocaleString()} XP
                  </div>

                  <div className="mt-2 text-xs font-bold text-primary-text leading-snug">
                    {m.rewardLabel}
                  </div>
                </div>

                {isUnlocked && !isClaimed && onClaimLevel && (
                  <button
                    type="button"
                    onClick={() => onClaimLevel(m.level)}
                    className="mt-2.5 w-full rounded bg-stadium-green hover:opacity-90 px-2 py-1 text-[11px] font-black text-white transition-colors cursor-pointer"
                  >
                    Claim Reward
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

