'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MATCH_TIMING } from '@wicket-royale/game-config';
import type { RoundResolutionDTO, SanitizedMatchState, StatKey } from '@wicket-royale/shared-types';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';

const POLL_MS = 1000;

/**
 * Follows one match.
 *
 * Updates arrive from polling, the live connection and the player's own actions, sometimes out of order.
 * They all go through `accept`, which ignores anything older than what is already shown.
 */
export function useMatch(matchId: string) {
  const [match, setMatch] = useState<SanitizedMatchState | null>(null);
  const [reveal, setReveal] = useState<RoundResolutionDTO | null>(null);
  const [choice, setChoice] = useState<{ roundId: string; stat: StatKey } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const latest = useRef<SanitizedMatchState | null>(null);
  const clockOffset = useRef(0);

  const accept = useCallback((next: SanitizedMatchState) => {
    const previous = latest.current;
    if (previous && next.stateVersion < previous.stateVersion) return;
    clockOffset.current = next.serverNow - Date.now();
    latest.current = next;
    setError(null);
    setMatch(next);
    // A finished round is shown once. On first load, an old round is not replayed.
    const round = next.lastRoundResult;
    if (previous && round && round.roundId !== previous.lastRoundResult?.roundId) setReveal(round);
  }, []);

  const load = useCallback(async () => {
    try {
      accept(await apiFetch<SanitizedMatchState>(`/matches/${matchId}/state`));
    } catch (err) {
      // A missed update is retried in a second. Only a match that never loaded is an error.
      if (!latest.current) setError((err as Error).message);
    }
  }, [accept, matchId]);

  useEffect(() => {
    latest.current = null;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      await load();
      if (live && latest.current?.state !== 'MATCH_COMPLETED') timer = setTimeout(poll, POLL_MS);
    };
    void poll();

    const socket = getSocket();
    const join = () => socket.emit('match:join', matchId);
    const onState = (next: SanitizedMatchState) => {
      if (next.matchId === matchId) accept(next);
    };
    socket.on('connect', join);
    socket.on('match:state', onState);
    if (socket.connected) join();
    return () => {
      live = false;
      clearTimeout(timer);
      socket.off('connect', join);
      socket.off('match:state', onState);
    };
  }, [accept, load, matchId]);

  useEffect(() => {
    if (!reveal) return;
    const timer = setTimeout(() => setReveal(null), MATCH_TIMING.ROUND_REVEAL_MS - 200);
    return () => clearTimeout(timer);
  }, [reveal]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  const act = useCallback(
    async (path: string, body?: object) =>
      accept(
        await apiFetch<SanitizedMatchState>(`/matches/${matchId}/${path}`, {
          method: 'POST',
          body: body ? JSON.stringify(body) : undefined,
        })
      ),
    [accept, matchId]
  );

  const secondsUntil = (serverTime: number) =>
    Math.max(0, Math.ceil((serverTime - (now + clockOffset.current)) / 1000));

  return {
    match,
    reveal,
    error,
    load,
    act,
    /** The player's choice belongs to one round, so an update can never replace or carry it over. */
    selectedStat: match && choice?.roundId === match.currentRoundId ? choice.stat : null,
    select: (stat: StatKey) => match && setChoice({ roundId: match.currentRoundId, stat }),
    secondsUntilStart: match ? secondsUntil(match.turnStartedAt) : 0,
    turnSeconds:
      match?.turnDeadlineAt
        ? Math.min(match.rules.turnTimerSeconds, secondsUntil(match.turnDeadlineAt))
        : null,
    matchSeconds: match?.matchDeadlineAt
      ? Math.min(match.rules.maxDurationSeconds, secondsUntil(match.matchDeadlineAt))
      : null,
  };
}
