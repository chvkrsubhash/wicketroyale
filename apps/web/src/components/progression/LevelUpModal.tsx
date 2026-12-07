'use client';

import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { getMilestoneForLevel } from '@wicket-royale/game-config';
import { apiFetch } from '@/lib/api';

export interface LevelClaimResult {
  level: number;
  coinsAwarded: number;
  cardsAwarded: { cardId: string; name: string; rarity: string }[];
  balance: number;
  claimedLevelRewards: number[];
}

interface LevelUpModalProps {
  open: boolean;
  level: number;
  onClose: () => void;
  onClaimed?: (result: LevelClaimResult) => void;
}

const PARTICLES = [
  { x: -120, y: -90, color: '#B8860B', delay: 0.05 },
  { x: 115, y: -85, color: '#166534', delay: 0.1 },
  { x: -95, y: 75, color: '#D97706', delay: 0.15 },
  { x: 105, y: 80, color: '#15803D', delay: 0.08 },
  { x: 0, y: -125, color: '#EAB308', delay: 0.12 },
  { x: -140, y: 5, color: '#22C55E', delay: 0.18 },
  { x: 140, y: -5, color: '#F59E0B', delay: 0.14 },
  { x: -55, y: -115, color: '#166534', delay: 0.2 },
  { x: 60, y: -110, color: '#B8860B', delay: 0.16 },
  { x: -70, y: 105, color: '#EAB308', delay: 0.22 },
  { x: 75, y: 100, color: '#16A34A', delay: 0.19 },
  { x: 0, y: 115, color: '#B8860B', delay: 0.24 },
];

export function LevelUpModal({ open, level, onClose, onClaimed }: LevelUpModalProps) {
  const prefersReduced = useReducedMotion();
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claimedResult, setClaimedResult] = useState<LevelClaimResult | null>(null);

  const milestone = getMilestoneForLevel(level);

  const handleClaim = async () => {
    setClaiming(true);
    setError(null);
    try {
      const res = await apiFetch<LevelClaimResult>(`/rewards/level/${level}/claim`, {
        method: 'POST',
      });
      setClaimedResult(res);
      onClaimed?.(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to claim level reward');
    } finally {
      setClaiming(false);
    }
  };

  const handleClose = () => {
    setClaimedResult(null);
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="level-up-title"
          onClick={handleClose}
        >
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.88, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-xl bg-white border-2 border-[#B8860B] shadow-2xl p-6 text-center overflow-visible"
          >
            {/* Celebratory Particle Bursts */}
            {!prefersReduced &&
              PARTICLES.map((p, idx) => (
                <motion.span
                  key={idx}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 0.4 }}
                  animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.25 }}
                  transition={{ duration: 0.9, delay: p.delay, ease: 'easeOut' }}
                  className="pointer-events-none absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
              ))}

            <div className="mx-auto mb-3 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FEF9E7] border-2 border-[#B8860B] shadow-sm">
              <span className="text-2xl font-black text-[#B8860B]">{level}</span>
            </div>

            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#166534]">
              Milestone Unlocked
            </p>
            <h2
              id="level-up-title"
              className="mt-1 text-2xl font-black tracking-tight text-slate-900"
            >
              LEVEL UP!
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              You reached <span className="font-bold text-slate-900">Level {level}</span>!
              {milestone ? ` Claim your milestone rewards below.` : ''}
            </p>

            {/* Unlocked Rewards Breakdown */}
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-left space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Unlocked Rewards
              </div>

              <div className="flex items-center justify-between rounded-md bg-white border border-slate-200 px-3 py-2">
                <span className="text-xs font-semibold text-slate-700">Royal Coins</span>
                <span className="text-sm font-black text-[#B8860B]">
                  +{milestone?.rewardCoins ?? 200} Coins
                </span>
              </div>

              {milestone?.rewardCardRarity && (
                <div className="flex items-center justify-between rounded-md bg-white border border-slate-200 px-3 py-2">
                  <span className="text-xs font-semibold text-slate-700">Player Card Drop</span>
                  <span
                    className={`text-xs font-black uppercase px-2 py-0.5 rounded ${
                      milestone.rewardCardRarity === 'EPIC'
                        ? 'bg-purple-100 text-purple-800 border border-purple-300'
                        : 'bg-sky-100 text-sky-800 border border-sky-300'
                    }`}
                  >
                    1x {milestone.rewardCardRarity} Card
                  </span>
                </div>
              )}

              {milestone?.rewardPackSlug && (
                <div className="flex items-center justify-between rounded-md bg-white border border-slate-200 px-3 py-2">
                  <span className="text-xs font-semibold text-slate-700">Bonus Pack</span>
                  <span className="text-xs font-black uppercase px-2 py-0.5 rounded bg-emerald-100 text-[#166534] border border-emerald-300">
                    1x Card Opener Pack
                  </span>
                </div>
              )}
            </div>

            {claimedResult && claimedResult.cardsAwarded.length > 0 && (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-left">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#166534] mb-1">
                  Cards Added to Collection
                </div>
                <div className="space-y-1">
                  {claimedResult.cardsAwarded.map((c, i) => (
                    <div key={`${c.cardId}-${i}`} className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{c.name}</span>
                      <span className="text-[10px] font-bold uppercase text-slate-600">{c.rarity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p className="mt-3 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <div className="mt-5 flex gap-2">
              {!claimedResult ? (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={handleClaim}
                  className="flex-1 rounded-lg bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 px-4 py-2.5 text-sm font-black text-white transition-colors cursor-pointer"
                >
                  {claiming ? 'Claiming...' : 'Claim Reward'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 rounded-lg bg-[#B8860B] hover:bg-[#9A7009] px-4 py-2.5 text-sm font-black text-white transition-colors cursor-pointer"
                >
                  Awesome! Continue
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-600 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

