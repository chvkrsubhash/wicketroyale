'use client';

import { useEffect, useId, useRef } from 'react';

export function ErrorCard({ message, retry = false, onAction }: {
  message: string;
  retry?: boolean;
  onAction: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();

  useEffect(() => {
    const dialog = ref.current!;
    const sync = () => {
      // The landscape gate hides the entire app in portrait, including its dialogs.
      const visible = dialog.closest('.wr-app')?.getClientRects().length;
      if (visible && !dialog.open) dialog.showModal();
      if (!visible && dialog.open) dialog.close();
    };
    const observer = new ResizeObserver(sync);
    observer.observe(dialog.closest('.wr-app')!);
    sync();
    return () => { observer.disconnect(); dialog.close(); };
  }, []);

  return (
    <dialog ref={ref} role="alertdialog" aria-labelledby={title} aria-describedby={description}
      onCancel={(event) => { event.preventDefault(); if (!retry) onAction(); }}
      className="wr-error-card">
      <span aria-hidden="true" className="wr-error-mark">!</span>
      <h2 id={title} className="font-headline text-xl font-bold text-primary-text">{retry ? 'Unable to load' : 'Something went wrong'}</h2>
      <p id={description} className="my-3 break-words text-sm text-primary-text font-medium">{message}</p>
      <button type="button" onClick={onAction} className="rounded-sm bg-error-crimson/20 border-2 border-error-crimson px-5 py-2 font-bold text-primary-text hover:bg-error-crimson/40 transition-colors cursor-pointer">
        {retry ? 'Try again' : 'Dismiss'}
      </button>
    </dialog>
  );
}
