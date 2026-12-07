'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { CricketFormat } from '@wicket-royale/shared-types';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAppStore } from '@/store/useAppStore';

export default function MultiplayerPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const pushToast = useAppStore((s) => s.pushToast);

  const [mode, setMode] = useState<'QUICK_PLAY' | 'RANKED'>('QUICK_PLAY');
  const [format, setFormat] = useState<CricketFormat>('T20I');
  const [deckSize, setDeckSize] = useState<5 | 10 | 15 | 20>(10);
  const [queued, setQueued] = useState(false);
  const [waitSec, setWaitSec] = useState(0);

  useEffect(() => {
    const socket = getSocket();

    const onFound = ({ matchId }: { matchId: string }) => {
      setQueued(false);
      pushToast('success', 'Opponent found! Entering Battle Arena...');
      router.push(`/battle/${matchId}`);
    };
    const onCancelled = () => {
      setQueued(false);
      setWaitSec(0);
    };

    socket.on('matchmaking:found', onFound);
    socket.on('matchmaking:cancelled', onCancelled);
    socket.on('disconnect', onCancelled);

    return () => {
      socket.off('matchmaking:found', onFound);
      socket.off('matchmaking:cancelled', onCancelled);
      socket.off('disconnect', onCancelled);
    };
  }, [router, pushToast]);

  useEffect(() => {
    if (!queued) return;
    const id = setInterval(() => setWaitSec((s) => s + 1), 1000);
    let cancelled = false;
    const statusPoll = window.setInterval(async () => {
      try {
        const st = await apiFetch<{ status: string; matchId: string | null }>('/matches/matchmaking/status');
        if (!cancelled && st.status === 'MATCHED' && st.matchId) {
          setQueued(false);
          setWaitSec(0);
          router.push(`/battle/${st.matchId}`);
        }
      } catch {
        // ignore transient poll errors
      }
    }, 2000);

    const botTimer = window.setTimeout(async () => {
      try {
        await apiFetch('/matches/matchmaking/cancel', { method: 'POST' }).catch(() => {});
        const res = await apiFetch<{ matchId: string }>('/matches/matchmaking/bot-fallback', {
          method: 'POST',
          body: JSON.stringify({ mode, format, deckSize }),
        });
        if (cancelled) return;
        getSocket().emit('matchmaking:cancel');
        setQueued(false);
        setWaitSec(0);
        router.push(`/battle/${res.matchId}`);
      } catch (err) {
        if (cancelled) return;
        setQueued(false);
        setWaitSec(0);
        pushToast('error', (err as Error).message);
      }
    }, 10_000);

    return () => {
      cancelled = true;
      clearInterval(id);
      window.clearInterval(statusPoll);
      window.clearTimeout(botTimer);
    };
  }, [queued, mode, format, deckSize, pushToast, router]);

  async function handleJoinQueue() {
    if (!user) {
      pushToast('error', 'Please sign in first to enter multiplayer matchmaking.');
      router.push('/login');
      return;
    }
    setQueued(true);
    setWaitSec(0);
    try {
      const joinRes = await apiFetch<{ status: string; matchId: string | null }>(
        '/matches/matchmaking/join',
        {
          method: 'POST',
          body: JSON.stringify({ mode, format, deckSize }),
        }
      );
      if (joinRes.status === 'MATCHED' && joinRes.matchId) {
        setQueued(false);
        setWaitSec(0);
        router.push(`/battle/${joinRes.matchId}`);
        return;
      }
    } catch (err) {
      setQueued(false);
      setWaitSec(0);
      pushToast('error', (err as Error).message);
      return;
    }

    getSocket().emit('matchmaking:join', { mode, format, deckSize });
  }

  function handleCancelQueue() {
    getSocket().emit('matchmaking:cancel');
    void apiFetch('/matches/matchmaking/cancel', { method: 'POST' }).catch(() => {});
    setQueued(false);
    setWaitSec(0);
  }

  return (
    <AppShell breadcrumb="Multiplayer">
      <div>
        <h1 className="font-headline text-headline-lg">Live Multiplayer Queue</h1>
        <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Match against live opponents in Casual Quick Play or Competitive Ranked Battles.
        </p>
      </div>

      <section className="max-w-2xl p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-gutter-lg">
        <div className="grid grid-cols-2 gap-gutter-md">
          <button
            type="button"
            disabled={queued}
            onClick={() => setMode('QUICK_PLAY')}
            className={`p-gutter-lg rounded-md border text-left ${
              mode === 'QUICK_PLAY'
                ? 'border-royal-gold bg-royal-gold/10'
                : 'border-dark-outline-variant bg-dark-surface-container'
            }`}
          >
            <h2 className="font-headline text-headline-sm">Quick Play</h2>
            <p className="text-body-sm text-secondary-text mt-1">Casual 1v1 • No Rating Risk</p>
          </button>

          <button
            type="button"
            disabled={queued}
            onClick={() => setMode('RANKED')}
            className={`p-gutter-lg rounded-md border text-left ${
              mode === 'RANKED'
                ? 'border-royal-gold bg-royal-gold/10'
                : 'border-dark-outline-variant bg-dark-surface-container'
            }`}
          >
            <h2 className="font-headline text-headline-sm text-royal-gold">Ranked Battle</h2>
            <p className="text-body-sm text-secondary-text mt-1">Elo Rating • Season 4 Ladder</p>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div>
            <label className="block text-label-md mb-1">Cricket Format</label>
            <select
              disabled={queued}
              value={format}
              onChange={(e) => setFormat(e.target.value as CricketFormat)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant"
            >
              <option value="T20I">T20 International</option>
              <option value="ODI">ODI</option>
              <option value="TEST">Test Cricket</option>
            </select>
          </div>
          <div>
            <label className="block text-label-md mb-1">Deck Size</label>
            <select
              disabled={queued}
              value={deckSize}
              onChange={(e) => setDeckSize(Number(e.target.value) as 5 | 10 | 15 | 20)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant"
            >
              <option value={5}>5 Cards Each</option>
              <option value={10}>10 Cards Each</option>
              <option value={15}>15 Cards Each</option>
              <option value={20}>20 Cards Each</option>
            </select>
          </div>
        </div>

        {queued ? (
          <div className="space-y-gutter-md">
            <WicketRoyaleLoader
              fullScreen={false}
              message={`Searching for ${mode.replace('_', ' ')} Opponent...`}
              subMessage={`Elapsed: ${waitSec}s • Matching format ${format} (${deckSize} cards)`}
            />
            <button
              type="button"
              onClick={handleCancelQueue}
              className="w-full py-gutter-sm rounded bg-error-crimson font-label font-semibold"
            >
              Cancel Queue
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleJoinQueue}
            className="w-full py-gutter-md rounded bg-royal-gold text-midnight-navy font-label font-semibold text-label-lg hover:opacity-90"
          >
            Find Opponent
          </button>
        )}
      </section>
    </AppShell>
  );
}

