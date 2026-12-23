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
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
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
            className="relative w-full max-w-md rounded-xl bg-light-surface-container-low border-2 border-royal-gold shadow-2xl p-6 text-center overflow-visible"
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

            <div className="mx-auto mb-3 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-royal-gold/15 border-2 border-royal-gold shadow-sm">
              <span className="text-2xl font-black text-royal-gold">{level}</span>
            </div>

            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-stadium-green">
              Milestone Unlocked
            </p>
            <h2
              id="level-up-title"
              className="mt-1 text-2xl font-black tracking-tight text-primary-text"
            >
              LEVEL UP!
            </h2>
            <p className="mt-1 text-xs text-secondary-text">
              You reached <span className="font-bold text-primary-text">Level {level}</span>!
              {milestone ? ` Claim your milestone rewards below.` : ''}
            </p>

            {/* Unlocked Rewards Breakdown */}
            <div className="mt-5 rounded-lg border border-light-outline-variant bg-light-surface-container-high p-4 text-left space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-secondary-text">
                Unlocked Rewards
              </div>

              <div className="flex items-center justify-between rounded-md bg-light-surface-container-low border border-light-outline-variant px-3 py-2">
                <span className="text-xs font-semibold text-secondary-text">Royal Coins</span>
                <span className="text-sm font-black text-royal-gold">
                  +{milestone?.rewardCoins ?? 200} Coins
                </span>
              </div>

              {milestone?.rewardCardRarity && (
                <div className="flex items-center justify-between rounded-md bg-light-surface-container-low border border-light-outline-variant px-3 py-2">
                  <span className="text-xs font-semibold text-secondary-text">Player Card Drop</span>
                  <span
                    className={`text-xs font-black uppercase px-2 py-0.5 rounded ${
                      milestone.rewardCardRarity === 'EPIC'
                        ? 'bg-rarity-epic/15 text-rarity-epic border border-rarity-epic'
                        : 'bg-info/15 text-info border border-info'
                    }`}
                  >
                    1x {milestone.rewardCardRarity} Card
                  </span>
                </div>
              )}

              {milestone?.rewardPackSlug && (
                <div className="flex items-center justify-between rounded-md bg-light-surface-container-low border border-light-outline-variant px-3 py-2">
                  <span className="text-xs font-semibold text-secondary-text">Bonus Pack</span>
                  <span className="text-xs font-black uppercase px-2 py-0.5 rounded bg-stadium-green/15 text-stadium-green border border-stadium-green">
                    1x Card Opener Pack
                  </span>
                </div>
              )}
            </div>

            {claimedResult && claimedResult.cardsAwarded.length > 0 && (
              <div className="mt-3 rounded-lg border border-stadium-green bg-stadium-green/15 p-3 text-left">
                <div className="text-[10px] font-bold uppercase tracking-wider text-stadium-green mb-1">
                  Cards Added to Collection
                </div>
                <div className="space-y-1">
                  {claimedResult.cardsAwarded.map((c, i) => (
                    <div key={`${c.cardId}-${i}`} className="flex items-center justify-between text-xs">
                      <span className="font-bold text-primary-text">{c.name}</span>
                      <span className="text-[10px] font-bold uppercase text-secondary-text">{c.rarity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p className="mt-3 rounded-md bg-error-crimson/20 border border-error-crimson px-3 py-2 text-xs font-medium text-light-error">
                {error}
              </p>
            )}

            <div className="mt-5 flex gap-2">
              {!claimedResult ? (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={handleClaim}
                  className="flex-1 rounded-lg bg-stadium-green hover:opacity-90 disabled:opacity-60 px-4 py-2.5 text-sm font-black text-white transition-colors cursor-pointer"
                >
                  {claiming ? 'Claiming...' : 'Claim Reward'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 rounded-lg bg-royal-gold hover:opacity-90 px-4 py-2.5 text-sm font-black text-white transition-colors cursor-pointer"
                >
                  Awesome! Continue
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container-highest px-4 py-2.5 text-xs font-bold text-secondary-text transition-colors cursor-pointer"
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

