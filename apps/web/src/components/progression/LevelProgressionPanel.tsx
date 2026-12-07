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
    <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
      {/* Header: Level Badge, Total XP & Dynamic Progress Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEF9E7] border-2 border-[#B8860B] shadow-sm">
            <div className="text-center leading-none">
              <span className="block text-[9px] font-bold uppercase text-[#B8860B]">LVL</span>
              <span className="text-lg font-black text-slate-900">{displayLevel}</span>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">Level Progression</h3>
            <p className="text-xs text-slate-500">
              Total Earned XP: <span className="font-bold text-slate-800">{xp.toLocaleString()} XP</span>
            </p>
          </div>
        </div>

        <div className="sm:text-right">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Next Level Target
          </div>
          <div className="text-sm font-black text-[#166534]">
            {progress.currentXp.toLocaleString()} / {progress.nextLevelXp.toLocaleString()} XP
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="h-3 w-full rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#166534] to-[#B8860B] transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(4, progress.progressPercent))}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] font-semibold text-slate-500">
          <span>Level {displayLevel} ({progress.prevLevelXp.toLocaleString()} XP)</span>
          <span>{progress.progressPercent}%</span>
          <span>Level {displayLevel + 1} ({progress.nextLevelXp.toLocaleString()} XP)</span>
        </div>
      </div>

      {/* Horizontal Scrollable Milestone Track */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Milestone Rewards Track
          </span>
          <span className="text-[10px] text-slate-400">Scroll horizontally →</span>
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
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : isUnlocked
                    ? 'border-[#B8860B] bg-[#FEF9E7]'
                    : isCurrentTarget
                    ? 'border-[#166534] bg-white ring-1 ring-[#166534]/30'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black text-slate-900">
                      Lvl {m.level - 1} → {m.level}
                    </span>
                    {isClaimed ? (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#166534]">
                        Claimed
                      </span>
                    ) : isUnlocked ? (
                      <span className="rounded bg-[#B8860B] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                        Ready
                      </span>
                    ) : isCurrentTarget ? (
                      <span className="rounded bg-[#166534] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                        Next
                      </span>
                    ) : (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600">
                        Locked
                      </span>
                    )}
                  </div>

                  <div className="mt-1 text-[10px] font-semibold text-slate-500">
                    {m.xpRequired.toLocaleString()} XP
                  </div>

                  <div className="mt-2 text-xs font-bold text-slate-800 leading-snug">
                    {m.rewardLabel}
                  </div>
                </div>

                {isUnlocked && !isClaimed && onClaimLevel && (
                  <button
                    type="button"
                    onClick={() => onClaimLevel(m.level)}
                    className="mt-2.5 w-full rounded bg-[#166534] hover:bg-[#14532D] px-2 py-1 text-[11px] font-black text-white transition-colors cursor-pointer"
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

