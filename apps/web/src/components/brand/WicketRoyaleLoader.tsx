'use client';

import { ErrorCard } from '../ErrorCard';

interface LoaderProps {
  message?: string;
  subMessage?: string;
  error?: string | null;
  onRetry?: () => void;
  onCancel?: () => void;
  cancelLabel?: string;
  fullScreen?: boolean;
  opening?: boolean;
}

export function WicketRoyaleLoader({
  message = 'Loading Wicket Royale…', subMessage, error, onRetry,
  onCancel, cancelLabel = 'Cancel',
  fullScreen = true, opening = false,
}: LoaderProps) {
  if (error && onRetry) return <ErrorCard message={error} retry onAction={onRetry} />;

  return (
    <div role="status" aria-live="polite" className={fullScreen
      ? 'fixed inset-0 z-50 grid place-items-center overflow-auto bg-light-surface-container-low p-4 text-center'
      : 'grid place-items-center p-4 text-center'}>
      {opening && (
        <picture className="absolute inset-0 animate-[pulse_3s_ease-in-out_infinite]">
          <source media="(min-width: 1024px)" srcSet="/images/loader-desktop.jpg" />
          <source media="(min-width: 640px)" srcSet="/images/loader-tablet.jpg" />
          <img src="/images/loader-mobile.jpg" alt="" className="h-full w-full object-cover transition-transform duration-1000 scale-100" />
        </picture>
      )}
      <div className={opening
        ? 'relative self-end mb-2 rounded-xl bg-light-surface-container-low px-6 py-3'
        : 'relative max-w-md'}>
        {!opening && (
          <div aria-hidden="true" className="wr-cricket">
            <span className="wr-stumps"><i /><i /><i /></span>
            <span className="wr-bat" />
            <span className="wr-ball" />
          </div>
        )}
        <p className="font-headline font-bold text-primary-text">{message}</p>
        {subMessage && <p className="mt-1 text-sm text-secondary-text">{subMessage}</p>}
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-4 inline-flex items-center justify-center rounded-md bg-error-crimson px-5 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity cursor-pointer"
          >
            {cancelLabel}
          </button>
        )}
      </div>
    </div>
  );
}
