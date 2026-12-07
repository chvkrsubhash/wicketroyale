'use client';

import { motion } from 'framer-motion';

export interface WicketRoyaleLoaderProps {
  message?: string;
  subMessage?: string;
  error?: string | null;
  onRetry?: () => void;
  fullScreen?: boolean;
}

export function WicketRoyaleLoader({
  message = 'Loading Wicket Royale...',
  subMessage = 'Preparing verified player cards and match engine',
  error = null,
  onRetry,
  fullScreen = true,
}: WicketRoyaleLoaderProps) {
  if (fullScreen) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-light-surface overflow-hidden"
        role="status"
        aria-live="polite"
      >
        {/* Resolution-aware Splash Artwork: Mobile / Tablet / Laptop-Desktop */}
        <img
          src="/images/loader-mobile.jpg"
          alt="Wicket Royale Loading Screen"
          className="block sm:hidden absolute inset-0 w-full h-full object-cover"
        />
        <img
          src="/images/loader-tablet.jpg"
          alt="Wicket Royale Loading Screen"
          className="hidden sm:block lg:hidden absolute inset-0 w-full h-full object-cover"
        />
        <img
          src="/images/loader-desktop.jpg"
          alt="Wicket Royale Loading Screen"
          className="hidden lg:block absolute inset-0 w-full h-full object-cover"
        />

        {/* Context Status Overlay + Retry Bar */}
        <div className="relative z-10 w-full max-w-lg mx-auto mb-8 px-gutter-lg">
          <div className="rounded-md bg-light-surface border border-royal-gold p-gutter-md text-center space-y-gutter-sm">
            {error ? (
              <div className="space-y-gutter-sm">
                <p className="font-headline text-headline-sm text-error-crimson">
                  Unable to Load
                </p>
                <p className="text-body-sm text-secondary-text">{error}</p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="px-gutter-lg py-gutter-xs rounded bg-royal-gold font-label font-semibold text-label-md hover:opacity-90"
                  >
                    Retry
                  </button>
                )}
              </div>
            ) : (
              <>
                <p className="font-headline text-headline-sm text-primary-text">
                  {message}
                </p>
                <p className="text-body-sm text-secondary-text">{subMessage}</p>
                <div className="w-full h-1.5 rounded-full bg-light-surface-container-high overflow-hidden">
                  <motion.div
                    className="h-full bg-royal-gold w-1/2"
                    animate={{ x: ['-100%', '200%'] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex items-center justify-center p-gutter-xl" role="status" aria-live="polite">
      <div className="w-full max-w-md rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl text-center space-y-gutter-lg">
        <div className="relative h-36 flex items-center justify-center overflow-hidden rounded bg-light-surface-container-low border border-light-outline-variant">
          <motion.div
            animate={{ y: [-4, 4, -4], rotate: [-8, -5, -8] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="w-16 h-24 rounded-sm bg-light-surface border-2 border-rarity-rare p-1.5 flex flex-col justify-between -mr-4 z-10"
          >
            <span className="h-1.5 w-8 rounded bg-rarity-rare/40" />
            <span className="h-8 w-full rounded-sm bg-light-surface-container-low border border-light-outline-variant" />
            <span className="h-1.5 w-10 rounded bg-light-outline-variant" />
          </motion.div>

          <motion.div
            animate={{ y: [3, -5, 3] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-20 h-28 rounded bg-light-surface border-2 border-royal-gold p-1.5 flex flex-col items-center justify-between z-20"
          >
            <img
              src="/images/wicket-royale-logo.jpg"
              alt="Wicket Royale"
              className="w-12 h-12 rounded-sm object-cover border border-royal-gold"
            />
            <span className="font-headline text-label-sm text-royal-gold tracking-tight">
              WICKET ROYALE
            </span>
          </motion.div>

          <motion.div
            animate={{ y: [-3, 5, -3], rotate: [8, 5, 8] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-16 h-24 rounded-sm bg-light-surface border-2 border-rarity-epic p-1.5 flex flex-col justify-between -ml-4 z-10"
          >
            <span className="h-1.5 w-8 rounded bg-rarity-epic/40" />
            <span className="h-8 w-full rounded-sm bg-light-surface-container-low border border-light-outline-variant" />
            <span className="h-1.5 w-10 rounded bg-light-outline-variant" />
          </motion.div>

          <motion.div
            animate={{ x: [-90, 90, -90], y: [14, -18, 14] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute bottom-3 w-4 h-4 rounded-full bg-error-crimson border border-white z-30"
          />
        </div>

        {error ? (
          <div className="space-y-gutter-md">
            <p className="font-headline text-headline-sm text-error-crimson">Unable to Load</p>
            <p className="text-body-sm text-secondary-text">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-gutter-lg py-gutter-sm rounded bg-royal-gold font-label font-semibold text-label-md hover:opacity-90"
              >
                Retry
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            <h2 className="font-headline text-headline-md text-primary-text">{message}</h2>
            <p className="text-body-sm text-secondary-text">{subMessage}</p>
          </div>
        )}
      </div>
    </div>
  );
}
