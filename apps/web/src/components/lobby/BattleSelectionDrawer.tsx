'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type {
  AIDifficulty,
  CricketFormat,
  SanitizedMatchState,
} from '@wicket-royale/shared-types';
import { getRankTierForRating } from '@wicket-royale/game-config';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { RankEmblem } from '@/components/progression/RankEmblem';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAppStore } from '@/store/useAppStore';

export function BattleSelectionDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const pushToast = useAppStore((s) => s.pushToast);

  const [tab, setTab] = useState<'MULTIPLAYER' | 'SINGLE_PLAYER' | 'PRACTICE'>('MULTIPLAYER');
  const [format, setFormat] = useState<CricketFormat>('T20I');
  const [deckSize, setDeckSize] = useState<5 | 10 | 15>(5);
  const [difficulty, setDifficulty] = useState<AIDifficulty>('MEDIUM');
  const [rankedModeType, setRankedModeType] = useState<'SOLO' | 'TEAMS'>('SOLO');
  const [queuedMode, setQueuedMode] = useState<'QUICK_PLAY' | 'RANKED' | null>(null);
  const [waitSec, setWaitSec] = useState(0);
  const [startingAI, setStartingAI] = useState(false);

  const onCloseRef = useRef(onClose);
  const pushToastRef = useRef(pushToast);
  const routerRef = useRef(router);
  onCloseRef.current = onClose;
  pushToastRef.current = pushToast;
  routerRef.current = router;

  useEffect(() => {
    if (!open) return;
    const socket = getSocket();

    const onFound = ({ matchId }: { matchId: string }) => {
      setQueuedMode(null);
      setWaitSec(0);
      onClose();
      router.push(`/battle/${matchId}`);
    };
    const onCancelled = () => {
      setQueuedMode(null);
      setWaitSec(0);
    };

    socket.on('matchmaking:found', onFound);
    socket.on('matchmaking:cancelled', onCancelled);

    return () => {
      socket.off('matchmaking:found', onFound);
      socket.off('matchmaking:cancelled', onCancelled);
    };
  }, [open, onClose, router]);

  useEffect(() => {
    if (!queuedMode) return;
    const id = setInterval(() => setWaitSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [queuedMode]);

  useEffect(() => {
    if (!queuedMode) return;
    let cancelled = false;
    const statusPoll = window.setInterval(async () => {
      try {
        const st = await apiFetch<{ status: string; matchId: string | null }>('/matches/matchmaking/status');
        if (!cancelled && st.status === 'MATCHED' && st.matchId) {
          setQueuedMode(null);
          setWaitSec(0);
          onCloseRef.current();
          routerRef.current.push(`/battle/${st.matchId}`);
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
          body: JSON.stringify({ mode: queuedMode, format, deckSize }),
        });
        if (cancelled) return;
        getSocket().emit('matchmaking:cancel');
        setQueuedMode(null);
        setWaitSec(0);
        onCloseRef.current();
        routerRef.current.push(`/battle/${res.matchId}`);
      } catch (err) {
        if (cancelled) return;
        setQueuedMode(null);
        setWaitSec(0);
        pushToastRef.current('error', (err as Error).message);
      }
    }, 10_000);
    return () => {
      cancelled = true;
      window.clearInterval(statusPoll);
      window.clearTimeout(botTimer);
    };
  }, [queuedMode, format, deckSize]);

  if (!open) return null;

  if (queuedMode) {
    return (
      <WicketRoyaleLoader
        message={
          queuedMode === 'RANKED'
            ? `Searching for Ranked Opponent... (${waitSec}s)`
            : `Searching for Regular Opponent... (${waitSec}s)`
        }
        subMessage={`Matching ${format === 'T20I' ? 'T20' : format} • ${deckSize} Cards • Searching for live opponent`}
        onCancel={() => {
          getSocket().emit('matchmaking:cancel');
          void apiFetch('/matches/matchmaking/cancel', { method: 'POST' }).catch(() => {});
          setQueuedMode(null);
          setWaitSec(0);
        }}
        cancelLabel="Cancel Queue"
      />
    );
  }

  if (startingAI) {
    return (
      <WicketRoyaleLoader
        message="Preparing Arena..."
        subMessage={`Setting up ${format === 'T20I' ? 'T20' : format} • ${deckSize} Cards match`}
      />
    );
  }

  async function handleQueue(mode: 'QUICK_PLAY' | 'RANKED') {
    if (!user) {
      pushToast('error', 'Please sign in first.');
      router.push('/login');
      return;
    }
    if (queuedMode) {
      getSocket().emit('matchmaking:cancel');
      void apiFetch('/matches/matchmaking/cancel', { method: 'POST' }).catch(() => {});
      setQueuedMode(null);
      setWaitSec(0);
      return;
    }

    setQueuedMode(mode);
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
        setQueuedMode(null);
        setWaitSec(0);
        onClose();
        router.push(`/battle/${joinRes.matchId}`);
        return;
      }
    } catch (err) {
      setQueuedMode(null);
      setWaitSec(0);
      pushToast('error', (err as Error).message);
      return;
    }

    getSocket().emit('matchmaking:join', { mode, format, deckSize });
  }

  async function handleStartAI(isTutorial = false) {
    setStartingAI(true);
    try {
      const match = await apiFetch<SanitizedMatchState>('/matches/practice', {
        method: 'POST',
        body: JSON.stringify({
          format,
          deckSize: isTutorial ? 5 : deckSize,
          difficulty: isTutorial ? 'EASY' : difficulty,
          isTutorial,
          turnTimerSeconds: isTutorial ? 0 : 25,
        }),
      });
      onClose();
      router.push(`/battle/${match.matchId}`);
    } catch (err) {
      pushToast('error', (err as Error).message);
    } finally {
      setStartingAI(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="battle-drawer-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-md bg-light-surface border-2 border-royal-gold overflow-hidden"
      >
        {/* Top Navigation Tabs */}
        <div className="flex items-center justify-between px-gutter-lg py-gutter-sm border-b border-light-outline-variant bg-light-surface-container-low">
          <div className="flex items-center gap-gutter-sm" role="tablist">
            {(
              [
                ['MULTIPLAYER', 'Multiplayer'],
                ['SINGLE_PLAYER', 'Single Player'],
                ['PRACTICE', 'Practice'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`px-gutter-md py-gutter-xs rounded font-label font-bold text-label-md ${
                  tab === key
                    ? 'bg-royal-gold border border-royal-gold text-primary-text'
                    : 'text-secondary-text hover:bg-light-surface-container-high'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Battle Selection"
            className="w-8 h-8 rounded-sm bg-error-crimson/20 border-2 border-error-crimson text-primary-text flex items-center justify-center font-bold hover:bg-error-crimson/40"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-gutter-lg space-y-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 id="battle-drawer-title" className="font-headline text-headline-md">
              {tab === 'MULTIPLAYER'
                ? 'Multiplayer Arena'
                : tab === 'SINGLE_PLAYER'
                ? 'Single Player Campaign'
                : 'Practice & Tutorial'}
            </h2>
            <div className="flex items-center gap-gutter-xs">
              {(['T20I', 'ODI', 'TEST'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`px-gutter-sm py-1 rounded text-label-sm font-mono border ${
                    format === fmt
                      ? 'bg-royal-gold border-royal-gold font-bold'
                      : 'bg-light-surface border-light-outline-variant text-secondary-text'
                  }`}
                >
                  {fmt === 'T20I' ? 'T20' : fmt}
                </button>
              ))}
              <select
                aria-label="Deck size"
                value={deckSize}
                onChange={(e) => setDeckSize(Number(e.target.value) as 5 | 10 | 15)}
                className="px-gutter-sm py-1 rounded border border-light-outline-variant text-label-sm font-mono"
              >
                <option value={5}>5 Cards</option>
                <option value={10}>10 Cards</option>
                <option value={15}>15 Cards</option>
              </select>
            </div>
          </div>

          {/* Dual Mode Cards (Side-by-Side) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            {/* Left Card — Regular Battle */}
            <article className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div className="space-y-gutter-sm text-center">
                <div className="mx-auto w-14 h-14 rounded-full bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center">
                  <span className="material-symbols-outlined text-info text-display-md">
                    sports_cricket
                  </span>
                </div>
                <h3 className="font-headline text-headline-md">REGULAR BATTLE</h3>
                <p className="text-body-sm text-secondary-text">
                  {tab === 'MULTIPLAYER'
                    ? 'For practicing / Casual match'
                    : 'Play vs tactical AI opponent'}
                </p>
                {tab !== 'MULTIPLAYER' && (
                  <select
                    aria-label="AI Difficulty"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as AIDifficulty)}
                    className="w-full px-gutter-sm py-1 rounded border border-light-outline-variant text-body-sm"
                  >
                    <option value="EASY">Easy AI</option>
                    <option value="MEDIUM">Medium AI</option>
                    <option value="HARD">Hard AI</option>
                    <option value="EXPERT">Expert AI</option>
                  </select>
                )}
              </div>

              {tab === 'MULTIPLAYER' ? (
                <button
                  type="button"
                  onClick={() => handleQueue('QUICK_PLAY')}
                  className={`w-full py-gutter-sm rounded font-label font-bold text-label-lg border-2 text-primary-text ${
                    queuedMode === 'QUICK_PLAY'
                      ? 'bg-error-crimson/20 border-error-crimson'
                      : 'bg-stadium-green border-stadium-green hover:opacity-90'
                  }`}
                >
                  {queuedMode === 'QUICK_PLAY'
                    ? `Finding Match... (${waitSec}s) — Cancel`
                    : 'FIND A MATCH'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={startingAI}
                  onClick={() => handleStartAI(false)}
                  className="w-full py-gutter-sm rounded bg-stadium-green border-2 border-stadium-green text-primary-text font-label font-bold text-label-lg disabled:opacity-50"
                >
                  {startingAI ? 'Starting...' : 'FIND A MATCH'}
                </button>
              )}
            </article>

            {/* Right Card — Ranked Battle */}
            <article className="rounded-md border-2 border-royal-gold bg-light-surface p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between">
                <span className="text-label-sm font-mono text-royal-gold uppercase">
                  Season 4
                </span>
                <div className="inline-flex rounded border border-light-outline-variant overflow-hidden text-label-sm">
                  <button
                    type="button"
                    onClick={() => setRankedModeType('TEAMS')}
                    className={`px-2 py-0.5 ${
                      rankedModeType === 'TEAMS' ? 'bg-royal-gold' : 'text-secondary-text'
                    }`}
                  >
                    Teams
                  </button>
                  <button
                    type="button"
                    onClick={() => setRankedModeType('SOLO')}
                    className={`px-2 py-0.5 ${
                      rankedModeType === 'SOLO' ? 'bg-royal-gold' : 'text-secondary-text'
                    }`}
                  >
                    Solo
                  </button>
                </div>
              </div>

              <div className="space-y-gutter-sm text-center">
                <div className="flex justify-center">
                  <RankEmblem tier={getRankTierForRating(user?.rating ?? 0)} size="lg" />
                </div>
                <h3 className="font-headline text-headline-md">RANKED BATTLE</h3>
                <p className="text-body-sm text-secondary-text">
                  Play as per your rank ({rankedModeType === 'SOLO' ? '1v1 Ladder' : 'Squad Ladder'})
                </p>
              </div>

              {tab === 'MULTIPLAYER' ? (
                <button
                  type="button"
                  onClick={() => handleQueue('RANKED')}
                  className={`w-full py-gutter-sm rounded font-label font-bold text-label-lg border-2 text-primary-text ${
                    queuedMode === 'RANKED'
                      ? 'bg-error-crimson/20 border-error-crimson'
                      : 'bg-royal-gold border-royal-gold hover:opacity-90'
                  }`}
                >
                  {queuedMode === 'RANKED'
                    ? `Finding Match... (${waitSec}s) — Cancel`
                    : 'FIND RANKED MATCH'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={startingAI}
                  onClick={() => handleStartAI(true)}
                  className="w-full py-gutter-sm rounded bg-royal-gold border-2 border-royal-gold text-primary-text font-label font-bold text-label-lg disabled:opacity-50"
                >
                  {startingAI ? 'Starting...' : 'GUIDED TUTORIAL (5 CARDS)'}
                </button>
              )}
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}

