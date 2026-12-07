'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  ARENA_SELECTABLE_STATS,
  getStatClashCommentary,
  STAT_DEFINITIONS,
} from '@wicket-royale/game-config';
import type {
  RoundResolutionDTO,
  SanitizedMatchState,
  StatKey,
} from '@wicket-royale/shared-types';
import { CoinTossModal } from '@/components/battle/CoinTossModal';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAppStore } from '@/store/useAppStore';

export default function BattleArenaPage() {
  const params = useParams<{ matchId: string }>();
  const router = useRouter();
  const matchId = params.matchId;
  const pushToast = useAppStore((s) => s.pushToast);

  const [match, setMatch] = useState<SanitizedMatchState | null>(null);
  const [selectedStat, setSelectedStat] = useState<StatKey | null>(null);
  const [revealRound, setRevealRound] = useState<RoundResolutionDTO | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [showSurrender, setShowSurrender] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [matchSecondsLeft, setMatchSecondsLeft] = useState<number>(0);
  const [tossResultState, setTossResultState] = useState<{
    side: 'HEADS' | 'TAILS';
    youWon: boolean;
    winnerName: string;
  } | null>(null);
  const [tossDismissed, setTossDismissed] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadMatchState = useCallback(() => {
    setLoadError(null);
    return apiFetch<SanitizedMatchState>(`/matches/${matchId}/state`)
      .then((data) => {
        setMatch(data);
        if (data.yourCurrentCard) {
          const firstValid = ARENA_SELECTABLE_STATS.find(
            (s) =>
              s !== data.blockedStat &&
              data.yourCurrentCard?.stats[s] !== null &&
              data.yourCurrentCard?.stats[s] !== undefined
          );
          setSelectedStat(firstValid ?? null);
        }
      })
      .catch((err) => {
        setLoadError((err as Error).message);
      });
  }, [matchId]);

  // Initial load + Socket.IO live subscription + 2s REST sync for serverless
  useEffect(() => {
    loadMatchState();
    const syncId = window.setInterval(loadMatchState, 2000);

    const socket = getSocket();
    const joinMatch = () => socket.emit('match:join', matchId);
    socket.on('connect', joinMatch);
    if (socket.connected) joinMatch();

    const onState = (next: SanitizedMatchState) => {
      setMatch(next);
      if (next.yourCurrentCard) {
        const firstValid = ARENA_SELECTABLE_STATS.find(
          (s) =>
            s !== next.blockedStat &&
            next.yourCurrentCard?.stats[s] !== null &&
            next.yourCurrentCard?.stats[s] !== undefined
        );
        setSelectedStat(firstValid ?? null);
      }
    };

    const onRoundResult = (round: RoundResolutionDTO) => {
      setRevealRound(round);
      setTimeout(() => {
        setRevealRound(null);
      }, 2600);
    };

    const onOppDisconnect = (p: { graceSeconds: number }) => {
      pushToast('info', `Opponent disconnected. Waiting ${p.graceSeconds}s for reconnection...`);
    };

    const onOppReconnect = () => {
      pushToast('success', 'Opponent reconnected!');
    };

    socket.on('match:state', onState);
    socket.on('match:round-result', onRoundResult);
    socket.on('match:opponent-disconnected', onOppDisconnect);
    socket.on('match:opponent-reconnected', onOppReconnect);

    return () => {
      window.clearInterval(syncId);
      socket.off('connect', joinMatch);
      socket.off('match:state', onState);
      socket.off('match:round-result', onRoundResult);
      socket.off('match:opponent-disconnected', onOppDisconnect);
      socket.off('match:opponent-reconnected', onOppReconnect);
    };
  }, [matchId, pushToast, loadMatchState]);

  // Client visual countdown synced to server turnDeadlineAt & matchDeadlineAt
  useEffect(() => {
    if (!match || match.state === 'MATCH_COMPLETED') {
      setSecondsLeft(0);
      setMatchSecondsLeft(0);
      return;
    }
    const tick = () => {
      setSecondsLeft(
        match.turnDeadlineAt
          ? Math.max(0, Math.ceil((match.turnDeadlineAt - Date.now()) / 1000))
          : 0
      );
      setMatchSecondsLeft(
        match.matchDeadlineAt
          ? Math.max(0, Math.ceil((match.matchDeadlineAt - Date.now()) / 1000))
          : 0
      );
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [match]);

  async function handleTossCall(call: 'HEADS' | 'TAILS') {
    if (!match) return;
    try {
      const updated = await apiFetch<SanitizedMatchState>(`/matches/${matchId}/toss`, {
        method: 'POST',
        body: JSON.stringify({ call }),
      });
      setMatch(updated);
      setTossResultState({
        side: updated.tossSide,
        youWon: updated.tossWinnerId === updated.you.userId,
        winnerName: updated.tossWinnerName,
      });
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  async function handleConfirmSelection() {
    if (!match || !selectedStat || submitting) return;
    if (match.activePlayerId !== match.you.userId) return;

    setSubmitting(true);
    try {
      const updated = await apiFetch<SanitizedMatchState>(`/matches/${matchId}/select`, {
        method: 'POST',
        body: JSON.stringify({
          stat: selectedStat,
          roundId: match.currentRoundId,
        }),
      });
      if (updated.lastRoundResult) {
        setRevealRound(updated.lastRoundResult);
        setTimeout(() => setRevealRound(null), 2600);
      }
      setMatch(updated);
      if (updated.yourCurrentCard) {
        const firstValid = ARENA_SELECTABLE_STATS.find(
          (s) =>
            s !== updated.blockedStat &&
            updated.yourCurrentCard?.stats[s] !== null &&
            updated.yourCurrentCard?.stats[s] !== undefined
        );
        setSelectedStat(firstValid ?? null);
      }
    } catch (err) {
      pushToast('error', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSurrender() {
    try {
      const updated = await apiFetch<SanitizedMatchState>(`/matches/${matchId}/surrender`, {
        method: 'POST',
      });
      setMatch(updated);
      setShowSurrender(false);
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  if (!match || loadError) {
    return (
      <WicketRoyaleLoader
        message="Initializing Match & Recovering State..."
        subMessage="Dealing verified player cards and synchronizing pitch state"
        error={loadError}
        onRetry={loadMatchState}
      />
    );
  }

  // Block entering the match until the pre-match coin toss is completed and confirmed
  if ((!match.tossCompleted || (tossResultState && !tossDismissed)) && match.state !== 'MATCH_COMPLETED') {
    return (
      <div className="min-h-screen bg-light-surface">
        <CoinTossModal
          opponentName={match.opponent.username}
          onCallToss={handleTossCall}
          tossResult={tossResultState}
          onContinue={() => setTossDismissed(true)}
        />
      </div>
    );
  }

  const isYourTurn =
    match.state === 'WAITING_FOR_SELECTION' &&
    match.activePlayerId === match.you.userId &&
    !revealRound;
  const isCompleted = match.state === 'MATCH_COMPLETED';
  const totalCards = Math.max(1, match.you.cardsRemaining + match.opponent.cardsRemaining + match.prizePileCount);
  const yourPct = Math.round((match.you.cardsRemaining / totalCards) * 100);
  const oppPct = Math.max(0, 100 - yourPct);

  const activeCard = match.yourCurrentCard;
  const statDef = selectedStat ? STAT_DEFINITIONS[selectedStat] : null;
  const yourStatVal =
    activeCard && selectedStat ? activeCard.stats[selectedStat] : null;

  const revealedOppCard = revealRound
    ? match.isPlayer1
      ? revealRound.player2Card
      : revealRound.player1Card
    : null;

  const oppDisplayVal = revealRound
    ? match.isPlayer1
      ? revealRound.player2Value
      : revealRound.player1Value
    : '???';

  const didYouWinMatch = match.winnerId === match.you.userId;
  const isDrawMatch = isCompleted && match.winnerId === null;

  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-hidden bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Top Battle Header */}
      <header className="relative z-20 h-14 px-gutter-xl border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <Link href="/dashboard">
            <img
              src="/images/crest-logo.svg"
              alt="Wicket Royale"
              className="w-7 h-7 rounded-sm object-cover border border-royal-gold"
            />
          </Link>
          <div>
            <span className="font-headline text-headline-sm">
              {match.mode.replace('_', ' ')} • {match.rules.format}
            </span>
            <span className="ml-gutter-sm font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              MATCH #{match.matchId}
            </span>
            <span className="hidden md:inline ml-gutter-md px-2 py-0.5 rounded-sm bg-royal-gold/15 border border-royal-gold/50 font-mono text-mono-sm text-royal-gold">
              Toss ({match.tossSide}): {match.tossWinnerName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setShowLog((v) => !v)}
            aria-label="Toggle match activity log"
            className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm hover:border-royal-gold"
          >
            <span className="material-symbols-outlined text-body-md">receipt_long</span>
            <span className="hidden sm:inline">Log</span>
          </button>
          {!isCompleted && (
            <button
              type="button"
              onClick={() => setShowSurrender(true)}
              className="px-gutter-md py-1.5 rounded bg-error-crimson/20 border border-error-crimson text-light-error dark:text-dark-error text-label-sm font-semibold hover:bg-error-crimson hover:text-primary-text transition-colors duration-state-change"
            >
              Surrender
            </button>
          )}
        </div>
      </header>

      {/* Tutorial Hint Banner */}
      {match.tutorialHint && !isCompleted && (
        <div className="relative z-10 max-w-7xl w-full mx-auto px-gutter-xl pt-gutter-sm">
          <div className="p-gutter-sm rounded bg-stadium-green/30 border border-success text-body-sm text-primary-text">
            {match.tutorialHint}
          </div>
        </div>
      )}

      {/* Main Battle Stage */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-2 sm:px-4 lg:px-gutter-xl py-2 lg:py-gutter-lg grid grid-cols-12 gap-2 lg:gap-gutter-lg items-start lg:items-center">
        {/* PLAYER SECTION (Left 4 cols) */}
        <section aria-label="Your active card" className="col-span-4 flex flex-col gap-1.5 lg:gap-gutter-md">
          <div className="p-1.5 lg:p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-royal-gold flex items-center justify-between gap-1 lg:gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded-full bg-stadium-green text-primary-text flex items-center justify-center font-headline text-label-lg">
                {match.you.username.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-gutter-xs">
                  <span className="font-headline text-headline-sm">{match.you.username}</span>
                  {isYourTurn && (
                    <span className="px-1.5 py-0.5 rounded-sm bg-royal-gold text-midnight-navy text-label-sm font-semibold uppercase">
                      Your Turn
                    </span>
                  )}
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  Rating {match.you.rating} • {match.you.rankTier}
                </span>
              </div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-mono-md text-royal-gold font-bold">
                {match.you.cardsRemaining} Left
              </div>
              <div className="text-mono-sm text-success">
                {match.you.cardsWon} Won Cards
              </div>
            </div>
          </div>

          {activeCard ? (
            <article className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-royal-gold p-2 lg:p-gutter-md flex flex-col gap-1 lg:gap-gutter-sm">
              <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-xs">
                <span className="font-mono text-mono-sm text-royal-gold tabular-nums">
                  {activeCard.serialCode} • {activeCard.format}
                </span>
                <span className="px-gutter-sm py-0.5 rounded-sm bg-royal-gold/20 border border-royal-gold text-label-sm text-royal-gold uppercase">
                  {activeCard.rarity}
                </span>
              </div>

              <div className="flex items-center gap-2 lg:gap-gutter-md">
                <img
                  src={activeCard.artworkUrl || '/images/default-player.svg'}
                  alt={activeCard.playerName}
                  className="w-11 h-14 lg:w-20 lg:h-24 rounded object-cover object-top border border-royal-gold/50 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <h2 className="font-headline text-headline-md truncate">{activeCard.playerName}</h2>
                    <span className="font-mono text-mono-lg text-royal-gold tabular-nums font-bold">
                      {activeCard.overallRating}
                    </span>
                  </div>
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {activeCard.country} • {activeCard.role.replace('_', ' ')}
                  </p>
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Era ({activeCard.era})
                  </p>
                </div>
              </div>

              {/* Selectable Stat Rows */}
              <div className="space-y-1.5 mt-gutter-xs" role="radiogroup" aria-label="Select trump statistic">
                {ARENA_SELECTABLE_STATS.map((key) => {
                  const def = STAT_DEFINITIONS[key];
                  const val = activeCard.stats[key];
                  const isNull = val === null || val === undefined;
                  const isHatTrickBlocked = match.blockedStat === key;
                  const isDisabled = isNull || isHatTrickBlocked || !isYourTurn;
                  const isSelected = selectedStat === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => setSelectedStat(key)}
                      className={`w-full flex items-center justify-between px-2 py-0.5 lg:px-gutter-md lg:py-1.5 rounded border text-left transition-colors duration-state-change text-[11px] lg:text-body-sm ${
                        isSelected
                          ? 'bg-royal-gold/20 border-royal-gold'
                          : 'bg-light-surface-container dark:bg-dark-surface-container border-transparent hover:border-royal-gold/60'
                      } ${isNull || isHatTrickBlocked ? 'opacity-45 cursor-not-allowed' : ''}`}
                    >
                      <span className="text-body-sm font-medium">
                        {def.label}{' '}
                        <span className={`text-label-sm ${isSelected ? 'text-royal-gold' : 'text-secondary-text'}`}>
                          {def.direction === 'LOW' ? '▼ Lower Wins' : '▲'}
                        </span>
                        {isHatTrickBlocked && (
                          <span className="ml-2 px-1.5 py-0.5 rounded-sm bg-error-crimson/20 text-dark-error text-label-sm">
                            Max 2x
                          </span>
                        )}
                      </span>
                      <span
                        className={`font-mono text-mono-md tabular-nums ${
                          isSelected ? 'font-bold text-royal-gold' : 'font-semibold'
                        }`}
                      >
                        {isNull ? 'N/A' : val}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>
          ) : (
            <div className="p-gutter-xl rounded-md border border-dark-outline-variant text-center text-secondary-text">
              No cards remaining in deck.
            </div>
          )}
        </section>

        {/* CENTRAL BATTLE SECTION (Center 4 cols) */}
        <section aria-label="Battle comparison center" className="col-span-4 flex flex-col items-center justify-center gap-2 lg:gap-gutter-md text-center">
          <div className="w-full p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-xs">
            <div className="text-left">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">Round</span>
              <p className="font-mono text-mono-lg tabular-nums">
                {match.roundNumber} / {match.rules.deckSize}
              </p>
            </div>
            <div className="px-gutter-md py-gutter-xs rounded bg-light-surface dark:bg-dark-surface border border-royal-gold">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">TURN</span>
              <span className="font-mono text-mono-lg text-royal-gold tabular-nums font-bold">
                00:{String(secondsLeft).padStart(2, '0')}
              </span>
            </div>
            <div className="px-gutter-md py-gutter-xs rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">MATCH</span>
              <span className="font-mono text-mono-lg tabular-nums font-bold">
                {String(Math.floor(matchSecondsLeft / 60)).padStart(2, '0')}:
                {String(matchSecondsLeft % 60).padStart(2, '0')}
              </span>
            </div>
            <div className="text-right">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">Prize Pile</span>
              <p className="font-mono text-mono-lg text-royal-gold tabular-nums font-bold">
                {match.prizePileCount}
              </p>
            </div>
          </div>

          <div className="w-full p-2 lg:p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center gap-2 lg:gap-gutter-md">
            <span className="px-gutter-md py-1 rounded-sm bg-light-surface-container dark:bg-dark-surface-container font-headline text-headline-sm text-royal-gold">
              VS
            </span>

            <div className="w-full">
              <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                Selected Trump Statistic
              </p>
              <h3 className="font-headline text-headline-md mt-1 text-royal-gold">
                {statDef
                  ? `${statDef.label} ${statDef.direction === 'LOW' ? '▼' : '▲'}`
                  : 'Select a Statistic'}
              </h3>
            </div>

            <div className="w-full grid grid-cols-3 items-center gap-gutter-sm py-gutter-md border-y border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">YOU</span>
                <span className="font-mono text-mono-lg font-bold text-royal-gold tabular-nums">
                  {yourStatVal ?? '—'}
                </span>
              </div>
              <span className="font-headline text-headline-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">vs</span>
              <div>
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">OPPONENT</span>
                <span className="font-mono text-mono-lg font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {oppDisplayVal ?? 'N/A'}
                </span>
              </div>
            </div>

            {revealRound && (
              <div
                className={`w-full p-gutter-sm rounded text-label-lg font-semibold ${
                  revealRound.winnerId === match.you.userId
                    ? 'bg-stadium-green text-primary-text'
                    : revealRound.outcome === 'TIE'
                    ? 'bg-royal-gold text-midnight-navy'
                    : revealRound.outcome === 'VOID'
                    ? 'bg-dark-surface-container text-secondary-text'
                    : 'bg-error-crimson/20 border border-error-crimson text-dark-error'
                }`}
              >
                {revealRound.winnerId === match.you.userId ? (
                  <div>
                    <p>{getStatClashCommentary(revealRound.selectedStat, true)}</p>
                    <p className="text-xs opacity-90 mt-0.5">
                      Round Won! +{revealRound.cardsTransferred} Cards
                    </p>
                  </div>
                ) : revealRound.outcome === 'TIE' ? (
                  `Round Tied! Prize Pile: ${revealRound.prizePileCountAfter} Cards`
                ) : revealRound.outcome === 'VOID' ? (
                  'Stat Unavailable (N/A) — Round Voided'
                ) : (
                  <div>
                    <p>{getStatClashCommentary(revealRound.selectedStat, false)}</p>
                    <p className="text-xs opacity-90 mt-0.5">Round Lost to Opponent</p>
                  </div>
                )}
              </div>
            )}

            {isCompleted ? (
              <div className="w-full space-y-gutter-sm">
                <div
                  className={`w-full p-gutter-md rounded border font-headline text-headline-sm ${
                    didYouWinMatch
                      ? 'bg-stadium-green border-royal-gold text-primary-text'
                      : isDrawMatch
                      ? 'bg-royal-gold/20 border-royal-gold text-royal-gold'
                      : 'bg-error-crimson/20 border-error-crimson text-dark-error'
                  }`}
                >
                  {didYouWinMatch
                    ? 'MATCH VICTORY!'
                    : isDrawMatch
                    ? 'MATCH DRAW'
                    : 'MATCH DEFEAT'}
                </div>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <Link
                    href="/play"
                    className="py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold text-label-lg"
                  >
                    Play Again
                  </Link>
                  <button
                    type="button"
                    onClick={() => router.push('/dashboard')}
                    className="py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant font-label font-semibold text-label-lg"
                  >
                    Dashboard
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={!isYourTurn || !selectedStat || submitting}
                onClick={handleConfirmSelection}
                className="w-full py-gutter-md rounded bg-light-primary dark:bg-royal-gold text-light-on-primary dark:text-midnight-navy font-label font-semibold text-label-lg hover:opacity-90 disabled:opacity-40"
              >
                {submitting
                  ? 'Resolving...'
                  : isYourTurn
                  ? 'Confirm Selection'
                  : `Waiting for ${match.opponent.username}...`}
              </button>
            )}
          </div>

          <div className="w-full">
            <div className="flex justify-between text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1 font-mono tabular-nums">
              <span>You: {match.you.cardsRemaining}</span>
              <span>Match Progress</span>
              <span>Opp: {match.opponent.cardsRemaining}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex">
              <div className="h-full bg-royal-gold transition-all" style={{ width: `${yourPct}%` }} />
              <div className="h-full bg-error-crimson transition-all" style={{ width: `${oppPct}%` }} />
            </div>
          </div>
        </section>

        {/* OPPONENT SECTION (Right 4 cols) */}
        <section aria-label="Opponent card" className="col-span-4 flex flex-col gap-1.5 lg:gap-gutter-md">
          <div className="p-1.5 lg:p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-1 lg:gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded-full bg-dark-surface-container-high text-primary-text flex items-center justify-center font-headline text-label-lg">
                {match.opponent.username.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-gutter-xs">
                  <span className="font-headline text-headline-sm">{match.opponent.username}</span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-stadium-green/40 text-success text-label-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-success" />
                    {match.opponent.connected ? 'Online' : 'Reconnecting'}
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  Rating {match.opponent.rating} • {match.opponent.rankTier}
                </span>
              </div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-mono-md font-bold">{match.opponent.cardsRemaining} Left</div>
              <div className="text-mono-sm text-secondary-text">{match.opponent.cardsWon} Won Cards</div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {!revealedOppCard ? (
              <motion.article
                key="hidden-card"
                initial={{ opacity: 0.7, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.22 }}
                className="rounded-md bg-dark-surface-container-low border-2 border-dark-outline-variant p-3 lg:p-gutter-xl min-h-[210px] lg:min-h-[388px] flex flex-col items-center justify-center text-center gap-2 lg:gap-gutter-md"
              >
                <img
                  src="/images/crest-logo.svg"
                  alt="Hidden opponent card crest"
                  className="w-12 h-12 lg:w-20 lg:h-20 rounded-md object-cover border-2 border-royal-gold/60"
                />
                <div>
                  <h3 className="font-headline text-headline-md text-royal-gold">WICKET ROYALE</h3>
                  <p className="text-body-sm text-secondary-text mt-1">
                    Opponent card is sealed until statistic confirmation.
                  </p>
                </div>
                <span className="px-gutter-md py-1 rounded-sm bg-dark-surface-container border border-dark-outline-variant font-mono text-mono-sm text-secondary-text">
                  HIDDEN CARD
                </span>
              </motion.article>
            ) : (
              <motion.article
                key={`revealed-${revealedOppCard.id}`}
                initial={{ opacity: 0, rotateY: 25, scale: 0.96 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.26 }}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-rarity-epic p-2 lg:p-gutter-md flex flex-col gap-1 lg:gap-gutter-sm"
              >
                <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-xs">
                  <span className="font-mono text-mono-sm text-rarity-epic tabular-nums">
                    {revealedOppCard.serialCode} • {revealedOppCard.format}
                  </span>
                  <span className="px-gutter-sm py-0.5 rounded-sm bg-rarity-epic/20 border border-rarity-epic text-label-sm uppercase">
                    {revealedOppCard.rarity}
                  </span>
                </div>
                <div className="flex items-center gap-2 lg:gap-gutter-md">
                  <img
                    src={revealedOppCard.artworkUrl || '/images/default-player.svg'}
                    alt={revealedOppCard.playerName}
                    className="w-11 h-14 lg:w-20 lg:h-24 rounded object-cover object-top border border-rarity-epic/50 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h2 className="font-headline text-headline-md truncate">{revealedOppCard.playerName}</h2>
                      <span className="font-mono text-mono-lg text-royal-gold tabular-nums font-bold">
                        {revealedOppCard.overallRating}
                      </span>
                    </div>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {revealedOppCard.country} • {revealedOppCard.role.replace('_', ' ')}
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5 mt-gutter-xs">
                  {ARENA_SELECTABLE_STATS.slice(0, 5).map((k) => {
                    const def = STAT_DEFINITIONS[k];
                    const isActiveStat = revealRound?.selectedStat === k;
                    return (
                      <div
                        key={k}
                        className={`flex items-center justify-between px-gutter-md py-1.5 rounded ${
                          isActiveStat
                            ? 'bg-royal-gold/20 border border-royal-gold'
                            : 'bg-light-surface-container dark:bg-dark-surface-container'
                        }`}
                      >
                        <span className="text-body-sm">{def.label}</span>
                        <span className="font-mono text-mono-md tabular-nums font-semibold">
                          {revealedOppCard.stats[k] ?? 'N/A'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </motion.article>
            )}
          </AnimatePresence>
        </section>
      </main>

      {/* Slide-over Activity Log */}
      {showLog && (
        <aside className="fixed right-4 bottom-4 z-30 w-80 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-2xl">
          <div className="flex items-center justify-between pb-gutter-sm border-b border-dark-outline-variant mb-gutter-sm">
            <h3 className="font-headline text-headline-sm">Match Activity Log</h3>
            <button type="button" onClick={() => setShowLog(false)} aria-label="Close log">
              <span className="material-symbols-outlined text-body-lg">close</span>
            </button>
          </div>
          <ul className="space-y-1.5 text-body-sm font-mono max-h-56 overflow-y-auto">
            {match.recentLogs.map((entry, idx) => (
              <li key={idx} className="text-secondary-text">
                {entry}
              </li>
            ))}
          </ul>
        </aside>
      )}

      {/* Surrender Dialog */}
      {showSurrender && (
        <div
          className="fixed inset-0 z-40 bg-midnight-navy/80 flex items-center justify-center p-gutter-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="surrender-title"
        >
          <div className="w-full max-w-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <h2 id="surrender-title" className="font-headline text-headline-md">
              Surrender Match?
            </h2>
            <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Forfeiting awards the match to {match.opponent.username}.
            </p>
            <div className="flex justify-end gap-gutter-sm mt-gutter-sm">
              <button
                type="button"
                onClick={() => setShowSurrender(false)}
                className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-dark-outline-variant text-label-lg font-semibold"
              >
                Resume Battle
              </button>
              <button
                type="button"
                onClick={handleSurrender}
                className="px-gutter-md py-gutter-sm rounded bg-error-crimson text-primary-text text-label-lg font-semibold"
              >
                Confirm Surrender
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

