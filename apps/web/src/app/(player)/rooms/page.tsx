'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { CricketFormat } from '@wicket-royale/shared-types';
import { WicketRoyaleLoader } from '@/components/brand/WicketRoyaleLoader';
import { AppShell } from '@/components/layout/AppShell';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAppStore } from '@/store/useAppStore';

interface RoomDTO {
  _id: string;
  code: string;
  hostUserId: string;
  hostUsername: string;
  guestUserId: string | null;
  guestUsername: string | null;
  hostReady: boolean;
  guestReady: boolean;
  status: 'WAITING' | 'IN_MATCH' | 'CLOSED';
  matchId: string | null;
  settings: {
    format: CricketFormat;
    deckSize: 5 | 10 | 15 | 20;
    turnTimerSeconds: number;
  };
}

export default function RoomsPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const pushToast = useAppStore((s) => s.pushToast);

  const [format, setFormat] = useState<CricketFormat>('T20I');
  const [deckSize, setDeckSize] = useState<5 | 10 | 15 | 20>(10);
  const [joinCode, setJoinCode] = useState('');
  const [activeRoom, setActiveRoom] = useState<RoomDTO | null>(null);
  const [loading, setLoading] = useState(false);

  const roomId = activeRoom?._id;
  useEffect(() => {
    if (!roomId) return;
    const socket = getSocket();
    const joinRoom = () => socket.emit('room:join-channel', roomId);
    socket.on('connect', joinRoom);
    if (socket.connected) joinRoom();

    const onUpdated = (r: RoomDTO) => setActiveRoom(r);
    const onStarted = ({ matchId }: { matchId: string }) => {
      router.push(`/battle/${matchId}`);
    };
    socket.on('room:updated', onUpdated);
    socket.on('match:started', onStarted);

    // Light poll as backup so guest sees readiness/join updates even if socket joined late
    const poll = setInterval(() => {
      apiFetch<RoomDTO>(`/rooms/${roomId}`)
        .then((r) => {
          setActiveRoom(r);
          if (r.status === 'IN_MATCH' && r.matchId) {
            router.push(`/battle/${r.matchId}`);
          }
        })
        .catch(() => {});
    }, 3000);

    return () => {
      clearInterval(poll);
      socket.off('connect', joinRoom);
      socket.off('room:updated', onUpdated);
      socket.off('match:started', onStarted);
    };
  }, [roomId, router]);

  async function handleCreate() {
    setLoading(true);
    try {
      const room = await apiFetch<RoomDTO>('/rooms', {
        method: 'POST',
        body: JSON.stringify({ format, deckSize, turnTimerSeconds: 20 }),
      });
      setActiveRoom(room);
      pushToast('success', `Room ${room.code} created! Share the code with a friend.`);
    } catch (err) {
      pushToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const room = await apiFetch<RoomDTO>('/rooms/join', {
        method: 'POST',
        body: JSON.stringify({ code: joinCode.trim().toUpperCase() }),
      });
      setActiveRoom(room);
      pushToast('success', `Joined room ${room.code}`);
    } catch (err) {
      pushToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleReady() {
    if (!activeRoom) return;
    const updated = await apiFetch<RoomDTO>(`/rooms/${activeRoom._id}/ready`, {
      method: 'POST',
    });
    setActiveRoom(updated);
  }

  async function handleStartMatch() {
    if (!activeRoom) return;
    try {
      const res = await apiFetch<{ room: RoomDTO; matchId: string }>(
        `/rooms/${activeRoom._id}/start`,
        { method: 'POST' }
      );
      getSocket().emit('room:notify-start', activeRoom._id, res.matchId);
      router.push(`/battle/${res.matchId}`);
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  return (
    <AppShell breadcrumb="Private Rooms">
      <div>
        <h1 className="font-headline text-headline-lg">Private Rooms</h1>
        <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Create a custom room and invite a friend using your 6-character room code.
        </p>
      </div>

      {loading ? (
        <WicketRoyaleLoader
          fullScreen={false}
          message="Connecting to Private Room..."
          subMessage="Synchronizing room settings and player readiness"
        />
      ) : activeRoom ? (
        <section className="max-w-2xl p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-royal-gold space-y-gutter-lg">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-label-sm text-royal-gold uppercase">Room Code</span>
              <h2 className="font-mono text-display-md text-royal-gold tabular-nums">
                {activeRoom.code}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(activeRoom.code);
                pushToast('info', `Copied room code ${activeRoom.code}`);
              }}
              className="px-gutter-md py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant text-label-md"
            >
              Copy Code
            </button>
          </div>

          <div className="text-body-sm text-secondary-text">
            Format: <strong>{activeRoom.settings.format}</strong> • Deck Size:{' '}
            <strong>{activeRoom.settings.deckSize}</strong> • Timer:{' '}
            <strong>{activeRoom.settings.turnTimerSeconds}s</strong>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="p-gutter-md rounded bg-dark-surface-container border border-dark-outline-variant flex items-center justify-between">
              <div>
                <p className="text-label-sm text-secondary-text">HOST</p>
                <p className="font-headline text-headline-sm">{activeRoom.hostUsername}</p>
              </div>
              <span className="text-label-sm text-success">Ready</span>
            </div>

            <div className="p-gutter-md rounded bg-dark-surface-container border border-dark-outline-variant flex items-center justify-between">
              <div>
                <p className="text-label-sm text-secondary-text">CHALLENGER</p>
                <p className="font-headline text-headline-sm">
                  {activeRoom.guestUsername ?? 'Waiting...'}
                </p>
              </div>
              {activeRoom.guestUserId && (
                <span className={`text-label-sm ${activeRoom.guestReady ? 'text-success' : 'text-royal-gold'}`}>
                  {activeRoom.guestReady ? 'Ready' : 'Not Ready'}
                </span>
              )}
            </div>
          </div>

          <div className="flex gap-gutter-md">
            {activeRoom.hostUserId === user?.id ? (
              <button
                type="button"
                disabled={!activeRoom.guestUserId || !activeRoom.guestReady}
                onClick={handleStartMatch}
                className="px-gutter-xl py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold disabled:opacity-40"
              >
                Start Private Match
              </button>
            ) : (
              <button
                type="button"
                onClick={handleToggleReady}
                className="px-gutter-xl py-gutter-sm rounded bg-stadium-green text-primary-text font-label font-semibold"
              >
                {activeRoom.guestReady ? 'Cancel Ready' : 'Mark Ready'}
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
          <section className="p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-gutter-md">
            <h2 className="font-headline text-headline-md">Create Private Room</h2>
            <div className="grid grid-cols-2 gap-gutter-md">
              <div>
                <label className="block text-label-md mb-1">Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as CricketFormat)}
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant"
                >
                  <option value="T20I">T20I</option>
                  <option value="ODI">ODI</option>
                  <option value="TEST">Test</option>
                </select>
              </div>
              <div>
                <label className="block text-label-md mb-1">Deck Size</label>
                <select
                  value={deckSize}
                  onChange={(e) => setDeckSize(Number(e.target.value) as 5 | 10 | 15 | 20)}
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={20}>20</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleCreate}
              className="w-full py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold"
            >
              Create Private Room
            </button>
          </section>

          <section className="p-gutter-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-gutter-md">
            <h2 className="font-headline text-headline-md">Join by Room Code</h2>
            <form onSubmit={handleJoin} className="space-y-gutter-md">
              <div>
                <label htmlFor="room-code" className="block text-label-md mb-1">
                  6-Character Room Code
                </label>
                <input
                  id="room-code"
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. A1B2C3"
                  className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-dark-outline-variant font-mono uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-gutter-sm rounded bg-dark-surface-container-high border border-royal-gold font-label font-semibold"
              >
                Join Room
              </button>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}

