'use client';

import { motion } from 'framer-motion';

export function CricketLoadingScreen({
  title = 'Preparing the Pitch...',
  subtitle = 'Synchronizing verified player cards & match state',
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface p-gutter-xl">
      <div className="max-w-md w-full rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl text-center space-y-gutter-lg">
        {/* Animated Cricket Bat -> Ball -> Wickets Scene */}
        <div className="relative mx-auto w-72 h-36 rounded bg-light-surface-container-low border border-light-outline-variant overflow-hidden flex items-end justify-between px-6 pb-4">
          {/* Pitch Crease Line */}
          <div className="absolute inset-x-4 bottom-3 h-0.5 bg-stadium-green/30" />

          {/* Swinging Cricket Bat (Left) */}
          <motion.svg
            viewBox="0 0 60 90"
            className="w-14 h-24 origin-top-left z-10"
            animate={{ rotate: [18, -32, 18] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Bat Handle */}
            <rect x="26" y="4" width="6" height="24" rx="2" fill="#0F172A" />
            {/* Bat Blade */}
            <rect x="20" y="28" width="18" height="54" rx="3" fill="#D9A05B" stroke="#B8860B" strokeWidth="2" />
          </motion.svg>

          {/* Cricket Ball Flying Across Pitch */}
          <motion.div
            className="absolute bottom-8 left-16 w-4 h-4 rounded-full bg-error-crimson border border-white z-20"
            animate={{
              x: [0, 95, 165, 165],
              y: [-4, -28, -2, -2],
              scale: [1, 1.1, 1, 0.9],
              opacity: [1, 1, 1, 0],
            }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Three Stumps & Flying Bails (Right) */}
          <div className="relative flex items-end gap-1.5 z-10 pb-0.5">
            {/* Left Bail */}
            <motion.div
              className="absolute -top-2 left-0 w-3.5 h-1 rounded-sm bg-royal-gold"
              animate={{
                x: [0, 0, -10, -14],
                y: [0, 0, -16, -8],
                rotate: [0, 0, -35, -60],
                opacity: [1, 1, 1, 0],
              }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            />
            {/* Right Bail */}
            <motion.div
              className="absolute -top-2 right-0 w-3.5 h-1 rounded-sm bg-royal-gold"
              animate={{
                x: [0, 0, 12, 18],
                y: [0, 0, -18, -6],
                rotate: [0, 0, 40, 75],
                opacity: [1, 1, 1, 0],
              }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            />
            {/* Stump 1 */}
            <motion.div
              className="w-1.5 h-16 rounded-t-sm bg-royal-gold origin-bottom"
              animate={{ rotate: [0, 0, -8, 0] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            {/* Stump 2 (Middle) */}
            <motion.div
              className="w-1.5 h-16 rounded-t-sm bg-royal-gold origin-bottom"
              animate={{ rotate: [0, 0, 12, 0] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            {/* Stump 3 */}
            <motion.div
              className="w-1.5 h-16 rounded-t-sm bg-royal-gold origin-bottom"
              animate={{ rotate: [0, 0, 18, 0] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="font-headline text-headline-md text-primary-text">{title}</h2>
          <p className="text-body-sm text-secondary-text">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

