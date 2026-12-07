'use client';

import { motion } from 'framer-motion';

export function FielderLoadingScreen({
  title = 'Entering the Pavilion...',
  subtitle = 'Fielder sending it in — loading your dashboard',
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface p-gutter-xl">
      <div className="max-w-md w-full rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl text-center space-y-gutter-lg">
        {/* Animated Fielder Hand Releasing Cricket Ball */}
        <div className="relative mx-auto w-72 h-36 rounded bg-light-surface-container-low border border-light-outline-variant overflow-hidden flex items-end justify-between px-6 pb-4">
          {/* Outfield Grass Strip */}
          <div className="absolute inset-x-0 bottom-0 h-5 bg-stadium-green/15 border-t border-stadium-green/30" />

          {/* Fielder Silhouette + Throwing Arm (Left) */}
          <div className="relative flex flex-col items-center z-10 pb-1">
            <svg viewBox="0 0 64 84" className="w-16 h-20">
              {/* Head */}
              <circle cx="24" cy="16" r="8" fill="#0F172A" />
              {/* Torso */}
              <path d="M14 28 C14 24, 34 24, 34 28 L32 54 L16 54 Z" fill="#166534" />
              {/* Legs */}
              <rect x="16" y="54" width="6" height="22" rx="2" fill="#0F172A" />
              <rect x="26" y="54" width="6" height="22" rx="2" fill="#0F172A" />
            </svg>
            {/* Animated Throwing Arm + Hand */}
            <motion.svg
              viewBox="0 0 40 40"
              className="w-10 h-10 absolute -top-1 left-7 origin-bottom-left"
              animate={{ rotate: [-55, 25, -55] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <rect x="2" y="16" width="24" height="6" rx="3" fill="#0F172A" />
              <circle cx="28" cy="19" r="4" fill="#D9A05B" />
            </motion.svg>
          </div>

          {/* Ball Going Out of Fielder's Hand */}
          <motion.div
            className="absolute bottom-16 left-16 w-4 h-4 rounded-full bg-error-crimson border border-white z-20"
            animate={{
              x: [0, 80, 175],
              y: [0, -34, 10],
              scale: [0.95, 1.15, 0.9],
              opacity: [0, 1, 1, 0],
            }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
          />

          {/* Keeper / Stumps Target (Right) */}
          <div className="flex items-end gap-1 z-10 pb-1">
            <div className="w-1.5 h-12 rounded-t-sm bg-royal-gold" />
            <div className="w-1.5 h-12 rounded-t-sm bg-royal-gold" />
            <div className="w-1.5 h-12 rounded-t-sm bg-royal-gold" />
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

