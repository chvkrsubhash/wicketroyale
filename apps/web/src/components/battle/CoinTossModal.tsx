'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

export function CoinTossModal({
  opponentName,
  onCallToss,
  tossResult,
  secondsUntilStart,
  canStartNow,
  onContinue,
}: {
  opponentName: string;
  onCallToss: (call: 'HEADS' | 'TAILS') => Promise<void>;
  tossResult: {
    side: 'HEADS' | 'TAILS';
    youWon: boolean;
    winnerName: string;
  } | null;
  /** Round 1 starts by itself after this. */
  secondsUntilStart: number;
  /** Only a bot can be made to start early. */
  canStartNow: boolean;
  onContinue: () => void;
}) {
  const [flipping, setFlipping] = useState(false);
  const [selectedCall, setSelectedCall] = useState<'HEADS' | 'TAILS' | null>(null);

  async function handlePick(call: 'HEADS' | 'TAILS') {
    if (flipping || tossResult) return;
    setSelectedCall(call);
    setFlipping(true);
    try {
      await Promise.all([
        onCallToss(call),
        new Promise((resolve) => setTimeout(resolve, 950)),
      ]);
    } finally {
      setFlipping(false);
    }
  }

  const displayFace = flipping
    ? '...'
    : tossResult
    ? tossResult.side === 'HEADS'
      ? 'H'
      : 'T'
    : selectedCall === 'TAILS'
    ? 'T'
    : 'H';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="toss-title"
    >
      <div className="w-full max-w-md rounded-md bg-light-surface border-2 border-royal-gold p-gutter-xl text-center space-y-gutter-lg">
        <span className="inline-block px-gutter-md py-1 rounded-sm bg-royal-gold/15 border border-royal-gold text-label-sm text-royal-gold uppercase">
          Pre-Match Coin Toss
        </span>

        {/* Animated Coin */}
        <div className="flex justify-center py-2">
          <motion.div
            animate={
              flipping
                ? {
                    rotateY: [0, 360, 720, 1080],
                    y: [0, -32, -16, 0],
                    scale: [1, 1.15, 1.05, 1],
                  }
                : { rotateY: 0, y: 0, scale: 1 }
            }
            transition={{ duration: 0.95, ease: 'easeInOut' }}
            className="w-20 h-20 rounded-full bg-royal-gold border-4 border-light-outline-variant flex items-center justify-center font-headline text-display-md text-white select-none"
          >
            {displayFace}
          </motion.div>
        </div>

        {!tossResult || flipping ? (
          <>
            <div className="space-y-1">
              <h2 id="toss-title" className="font-headline text-headline-md">
                {flipping ? `Spinning Coin (Called ${selectedCall})...` : 'Call Heads or Tails'}
              </h2>
              <p className="text-body-sm text-secondary-text">
                The toss winner gets the first try in Round 1 against{' '}
                <strong>{opponentName}</strong>.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-gutter-md">
              <button
                type="button"
                disabled={flipping}
                onClick={() => handlePick('HEADS')}
                className="py-gutter-md rounded bg-royal-gold font-label font-semibold text-label-lg hover:opacity-90 disabled:opacity-50"
              >
                Call Heads
              </button>
              <button
                type="button"
                disabled={flipping}
                onClick={() => handlePick('TAILS')}
                className="py-gutter-md rounded bg-stadium-green font-label font-semibold text-label-lg hover:opacity-90 disabled:opacity-50"
              >
                Call Tails
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2">
              <h2 id="toss-title" className="font-headline text-headline-md">
                Coin Landed {tossResult.side}!
              </h2>
              <p
                className={`p-gutter-sm rounded border text-body-md font-semibold ${
                  tossResult.youWon
                    ? 'bg-stadium-green/10 border-stadium-green text-stadium-green'
                    : 'bg-light-surface-container-low border-light-outline-variant text-primary-text'
                }`}
              >
                {tossResult.youWon
                  ? 'You won the toss and get the first try!'
                  : `${tossResult.winnerName} won the toss and goes first.`}
              </p>
            </div>
            <button
              type="button"
              disabled={!canStartNow}
              onClick={onContinue}
              className="w-full py-gutter-md rounded bg-royal-gold font-label font-semibold text-label-lg hover:opacity-90 disabled:opacity-70"
            >
              {canStartNow ? `Start Round 1 → (${secondsUntilStart})` : `Round 1 starts in ${secondsUntilStart}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

