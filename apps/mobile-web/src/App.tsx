import React, { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, getMobileSocket, getToken, setToken } from './api';

interface AuthUser {
  id: string;
  username: string;
  role: string;
  isGuest: boolean;
  level: number;
  coins: number;
  rating: number;
}

interface DashboardDTO {
  isGuest: boolean;
  username: string;
  level: number;
  xp: number;
  claimedLevelRewards?: number[];
  coins: number;
  rating: number;
  rankTier: string;
  wins: number;
  losses: number;
  winRate: number;
  currentStreak: number;
  bestStreak: number;
  totalMatches: number;
  collectionOwned: number;
  collectionTotal: number;
  activeMatch?: { matchId: string; mode: string } | null;
}

interface MaintenanceDTO {
  enabled: boolean;
  endsAt: string | null;
  title: string;
  gameNews: string;
  updateInfo: string;
}

interface CardDTO {
  id: string;
  serialCode?: string;
  playerName: string;
  countryCode: string;
  format: string;
  rarity: string;
  overallRating: number;
  artworkUrl?: string;
  stats: Record<string, number | null>;
}

interface MatchStateDTO {
  matchId: string;
  mode: string;
  state: string;
  stateVersion: number;
  isPlayer1: boolean;
  currentRoundId: string;
  turnStartedAt: number;
  serverNow: number;
  tossSide: string;
  tossWinnerName: string;
  roundNumber: number;
  activePlayerId: string;
  blockedStat?: string | null;
  turnDeadlineAt?: number;
  matchDeadlineAt?: number;
  tossCompleted: boolean;
  prizePileCount: number;
  winnerId: string | null;
  you: { userId: string; username: string; cardsRemaining: number; cardsWon: number; rating: number };
  opponent: { userId: string; username: string; cardsRemaining: number; cardsWon: number; rating: number };
  yourCurrentCard: CardDTO | null;
  revealedOpponentCard: CardDTO | null;
  lastRoundResult: {
    roundId: string;
    selectedStat: string;
    player1Card: CardDTO;
    player2Card: CardDTO;
    timestamp: string;
    outcome: string;
    winnerId: string | null;
    cardsTransferred: number;
  } | null;
}

const RANK_LEAGUES = [
  { name: 'Gully League', slug: 'gully-league', min: 0, max: 499 },
  { name: 'Club Circuit', slug: 'club-circuit', min: 500, max: 999 },
  { name: 'District Shield', slug: 'district-shield', min: 1000, max: 1499 },
  { name: 'First Class', slug: 'first-class', min: 1500, max: 1999 },
  { name: 'Franchise Premier', slug: 'franchise-premier', min: 2000, max: 2499 },
  { name: 'International Cap', slug: 'international-cap', min: 2500, max: 4999 },
  { name: 'Legends', slug: 'legends', min: 5000, max: null },
];

const LEVEL_MILESTONES = [
  { level: 2, xp: 100, label: '100 Coins' },
  { level: 3, xp: 300, label: '100 Coins' },
  { level: 4, xp: 600, label: '150 Coins + 1x Rare Card' },
  { level: 5, xp: 1000, label: '150 Coins + 1x Card Opener Pack' },
  { level: 6, xp: 1500, label: '150 Coins' },
  { level: 7, xp: 2100, label: '150 Coins' },
  { level: 8, xp: 2800, label: '200 Coins + 1x Rare Card' },
  { level: 9, xp: 3600, label: '200 Coins + 1x Epic Card' },
  { level: 10, xp: 4500, label: '250 Coins + 1x Epic Card' },
];

function getLevelProgress(xp: number) {
  let lvl = 1;
  let prevXp = 0;
  let nextXp = 100;
  for (const m of LEVEL_MILESTONES) {
    if (xp >= m.xp) {
      lvl = m.level;
      prevXp = m.xp;
    } else {
      nextXp = m.xp;
      break;
    }
  }
  if (xp >= 4500) {
    const extra = Math.floor((xp - 4500) / 1000);
    lvl = 10 + extra;
    prevXp = 4500 + extra * 1000;
    nextXp = prevXp + 1000;
  }
  const pct = nextXp > prevXp ? Math.round(((xp - prevXp) / (nextXp - prevXp)) * 100) : 100;
  return { level: lvl, prevXp, nextXp, pct: Math.min(100, Math.max(0, pct)) };
}

const ARENA_STATS = [
  { key: 'matches', label: 'Matches' },
  { key: 'runs', label: 'Runs' },
  { key: 'battingAverage', label: 'Bat Avg' },
  { key: 'battingStrikeRate', label: 'Bat SR' },
  { key: 'wickets', label: 'Wickets' },
  { key: 'bowlingAverage', label: 'Bowl Avg' },
  { key: 'bowlingEconomy', label: 'Economy' },
];

const COMMENTARY: Record<string, { win: string; lose: string }> = {
  battingAverage: { win: 'You hit sixes! Superior batting average!', lose: 'Opponent hit a six against you!' },
  wickets: { win: 'Clean bowled! You bowled your opponent out!', lose: 'Bowled by opponent’s lethal spell!' },
  matches: { win: 'You had far more experience on the pitch!', lose: 'Opponent’s match experience outplayed you!' },
  bowlingAverage: { win: 'Deadly precision! Your bowling average dominated!', lose: 'Opponent’s sharp bowling average beat you!' },
  bowlingEconomy: { win: 'Tight spell! You choked the run rate!', lose: 'Opponent’s tight economy tied you down!' },
  runs: { win: 'Run machine! Massive total!', lose: 'Opponent outscored you!' },
  battingStrikeRate: { win: 'Blistering strike rate! Boundaries everywhere!', lose: 'Opponent’s strike rate overwhelmed you!' },
};

function getLeague(rating: number) {
  return RANK_LEAGUES.find((t) => rating >= t.min && (t.max === null || rating <= t.max)) ?? RANK_LEAGUES[0];
}

function StadiumPitchBackdrop() {
  return (
    <>
      <div className="stadium-stripes" aria-hidden="true" />
      <svg viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" className="stadium-svg" aria-hidden="true">
        <ellipse cx="600" cy="370" rx="545" ry="315" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="14 8" opacity="0.75" />
        <ellipse cx="600" cy="370" rx="330" ry="195" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="10 10" opacity="0.6" />
        <rect x="535" y="230" width="130" height="280" rx="10" fill="#E7D3A7" stroke="#B8860B" strokeWidth="3" opacity="0.92" />
        <line x1="520" y1="265" x2="680" y2="265" stroke="#FFFFFF" strokeWidth="3" />
        <line x1="520" y1="475" x2="680" y2="475" stroke="#FFFFFF" strokeWidth="3" />
      </svg>
    </>
  );
}

function BatBallLoader({ message, subMessage, onCancel }: { message: string; subMessage?: string; onCancel?: () => void }) {
  return (
    <div className="stadium-wrap" style={{ justifyContent: 'center', alignItems: 'center', padding: 14 }}>
      <StadiumPitchBackdrop />
      <div className="hud-card-gold" style={{ position: 'relative', zIndex: 10, padding: 18, textAlign: 'center', width: 'min(320px, 100%)' }}>
        <div className="wr-cricket">
          <span className="wr-stumps"><i /><i /><i /></span>
          <span className="wr-bat" />
          <span className="wr-ball" />
        </div>
        <div style={{ fontWeight: 900, fontSize: 15 }}>{message}</div>
        {subMessage && <div style={{ fontSize: 11, color: '#334155', marginTop: 4 }}>{subMessage}</div>}
        {onCancel && (
          <button className="btn btn-red" style={{ marginTop: 10 }} onClick={onCancel}>
            Cancel Queue
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [opening, setOpening] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [startingMatch, setStartingMatch] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [dash, setDash] = useState<DashboardDTO | null>(null);
  const [maintenance, setMaintenance] = useState<MaintenanceDTO | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const [battleOpen, setBattleOpen] = useState(false);
  const [battleTab, setBattleTab] = useState<'MULTIPLAYER' | 'SINGLE_PLAYER' | 'PRACTICE'>('MULTIPLAYER');
  const [format, setFormat] = useState<'T20I' | 'ODI' | 'TEST'>('T20I');
  const [deckSize, setDeckSize] = useState<5 | 10 | 15>(5);
  const [rankedModeType, setRankedModeType] = useState<'SOLO' | 'TEAMS'>('SOLO');

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<'PROFILE' | 'STATS' | 'TEAMS' | 'SOCIAL' | 'INBOX' | 'SETTINGS'>('PROFILE');
  const [achievements, setAchievements] = useState<{ _id: string; title: string; description?: string; rewardCoins?: number; progress: number; targetCount: number; completed: boolean }[]>([]);
  const [friends, setFriends] = useState<{ _id: string; username: string; level: number }[]>([]);
  const [inbox, setInbox] = useState<{ _id: string; title: string; body: string }[]>([]);
  const [levelModalLvl, setLevelModalLvl] = useState<number | null>(null);

  const [leaguesOpen, setLeaguesOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [packsOpen, setPacksOpen] = useState(false);
  const [tournamentsOpen, setTournamentsOpen] = useState(false);
  const [deckBuilderOpen, setDeckBuilderOpen] = useState(false);
  const [decks, setDecks] = useState<{ _id: string; name: string; format: string; cardIds: string[] }[]>([]);
  const [newDeckName, setNewDeckName] = useState('My Mobile Squad');
  // Difference between the phone's clock and the server's, measured when a match update arrives.
  const clockOffset = useRef(0);
  const clockFor = useRef<MatchStateDTO | null>(null);
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [collection, setCollection] = useState<CardDTO[]>([]);
  const [packs, setPacks] = useState<{
    _id: string;
    name: string;
    category: string;
    description: string;
    costCoins: number;
    cardsPerPack: number;
    probabilities: Record<string, number>;
  }[]>([]);
  const [openedPackCards, setOpenedPackCards] = useState<CardDTO[]>([]);
  const [openingPackId, setOpeningPackId] = useState<string | null>(null);
  const [tournaments, setTournaments] = useState<{ _id: string; name: string; status: string; entryFeeCoins: number }[]>([]);

  const [queuedMode, setQueuedMode] = useState<'QUICK_PLAY' | 'RANKED' | null>(null);
  const [waitSec, setWaitSec] = useState(0);
  const [match, setMatch] = useState<MatchStateDTO | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const loadDash = useCallback(async () => {
    const d = await apiFetch<DashboardDTO>('/users/me/dashboard');
    setDash(d);
  }, []);

  const checkMaintenance = useCallback(() => {
    apiFetch<MaintenanceDTO>('/maintenance').then(setMaintenance).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setOpening(false), 2200);
    const clock = setInterval(() => setNowMs(Date.now()), 500);
    checkMaintenance();
    const mPoll = setInterval(checkMaintenance, 15000);

    (async () => {
      try {
        if (getToken()) {
          const me = await apiFetch<{ user: AuthUser | null }>('/auth/me');
          if (me?.user) {
            setUser(me.user);
            await loadDash();
          }
        }
      } catch {
        setToken(null);
      } finally {
        setCheckingAuth(false);
      }
    })();

    return () => {
      clearTimeout(t);
      clearInterval(clock);
      clearInterval(mPoll);
    };
  }, [loadDash, checkMaintenance]);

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
          const state = await apiFetch<MatchStateDTO>(`/matches/${st.matchId}/state`);
          if (!cancelled) setMatch(state);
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
        getMobileSocket().emit('matchmaking:cancel');
        setQueuedMode(null);
        setWaitSec(0);
        const state = await apiFetch<MatchStateDTO>(`/matches/${res.matchId}/state`);
        if (!cancelled) setMatch(state);
      } catch (err) {
        if (cancelled) return;
        setQueuedMode(null);
        setWaitSec(0);
        setErrorMsg(err instanceof Error ? err.message : 'Unable to start match');
      }
    }, 10_000);
    return () => {
      cancelled = true;
      window.clearInterval(statusPoll);
      window.clearTimeout(botTimer);
    };
  }, [queuedMode, format, deckSize]);

  useEffect(() => {
    if (!match) return;
    const sock = getMobileSocket();
    sock.emit('match:join', match.matchId);
    const onState = (next: MatchStateDTO) => {
      setMatch((prev) =>
        prev && prev.matchId === next.matchId && next.stateVersion >= prev.stateVersion ? next : prev
      );
    };
    sock.on('match:state', onState);
    const syncId = window.setInterval(() => {
      if (match.state === 'MATCH_COMPLETED') return;
      apiFetch<MatchStateDTO>(`/matches/${match.matchId}/state`)
        .then(onState)
        .catch(() => {});
    }, 1000);
    return () => {
      window.clearInterval(syncId);
      sock.off('match:state', onState);
    };
  }, [match?.matchId, match?.state]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const path = authMode === 'LOGIN' ? '/auth/login' : '/auth/register';
      const body =
        authMode === 'LOGIN'
          ? { identifier: identifier.trim(), password, rememberMe: true }
          : { username: identifier.trim(), email: email.trim(), password };
      const res = await apiFetch<{ user: AuthUser; accessToken: string }>(path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setToken(res.accessToken);
      setUser(res.user);
      await loadDash();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleGuest() {
    setBusy(true);
    try {
      const res = await apiFetch<{ user: AuthUser; accessToken: string }>('/auth/guest', { method: 'POST' });
      setToken(res.accessToken);
      setUser(res.user);
      await loadDash();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Guest sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    setToken(null);
    setUser(null);
    setDash(null);
    setMatch(null);
    setProfileOpen(false);
  }

  async function startAI(isTutorial = false) {
    setBattleOpen(false);
    setStartingMatch(true);
    try {
      const m = await apiFetch<MatchStateDTO>('/matches/practice', {
        method: 'POST',
        body: JSON.stringify({ format, deckSize: isTutorial ? 5 : deckSize, difficulty: isTutorial ? 'EASY' : 'MEDIUM', isTutorial }),
      });
      setMatch(m);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start match');
    } finally {
      setStartingMatch(false);
    }
  }

  async function startQueue(mode: 'QUICK_PLAY' | 'RANKED') {
    setBattleOpen(false);
    setWaitSec(0);
    setQueuedMode(mode);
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
        const state = await apiFetch<MatchStateDTO>(`/matches/${joinRes.matchId}/state`);
        setMatch(state);
        return;
      }
    } catch (err) {
      setQueuedMode(null);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to join queue');
      return;
    }

    const sock = getMobileSocket();
    const onFound = async ({ matchId }: { matchId: string }) => {
      sock.off('matchmaking:found', onFound);
      setQueuedMode(null);
      const state = await apiFetch<MatchStateDTO>(`/matches/${matchId}/state`);
      setMatch(state);
    };
    sock.on('matchmaking:found', onFound);
    sock.emit('matchmaking:join', { mode, format, deckSize });
  }

  if (match) clockOffset.current = clockFor.current === match ? clockOffset.current : match.serverNow - Date.now();
  clockFor.current = match;

  async function submitToss(choice: 'HEADS' | 'TAILS') {
    if (!match) return;
    const updated = await apiFetch<MatchStateDTO>(`/matches/${match.matchId}/toss`, {
      method: 'POST',
      body: JSON.stringify({ call: choice }),
    }).catch((err) => {
      setErrorMsg(err.message);
      return null;
    });
    if (updated) setMatch(updated);
  }

  async function playStat(stat: string) {
    if (!match) return;
    const updated = await apiFetch<MatchStateDTO>(`/matches/${match.matchId}/select`, {
      method: 'POST',
      body: JSON.stringify({ stat, roundId: match.currentRoundId }),
    }).catch((err) => {
      setErrorMsg(err.message);
      return null;
    });
    if (updated) {
      setMatch(updated);
      if (updated.state === 'MATCH_COMPLETED') await loadDash();
    }
  }

  async function claimLevelReward(lvl: number) {
    try {
      const res = await apiFetch<{ coinsAwarded: number }>(`/rewards/level/${lvl}/claim`, { method: 'POST' });
      notify(`Claimed Level ${lvl} reward: +${res.coinsAwarded} Coins!`);
      setLevelModalLvl(null);
      await loadDash();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to claim reward');
    }
  }

  const errorModal = errorMsg && (
    <div className="modal-backdrop" style={{ zIndex: 100 }} onClick={() => setErrorMsg(null)}>
      <div className="error-rect" onClick={(e) => e.stopPropagation()}>
        <div style={{ fontWeight: 900, color: '#991b1b', fontSize: 17, marginBottom: 6 }}>! Notice</div>
        <p style={{ fontSize: 13, margin: '0 0 14px' }}>{errorMsg}</p>
        <button className="btn btn-red" onClick={() => setErrorMsg(null)}>Dismiss</button>
      </div>
    </div>
  );

  if (opening) {
    return (
      <div className="opening-screen">
        <img src="/images/wicket-royale-logo.jpg" alt="Wicket Royale" style={{ width: 68, height: 68, borderRadius: 12, border: '2px solid #b8860b', objectFit: 'cover' }} />
        <div className="hud-card-gold" style={{ padding: '8px 16px', fontWeight: 900, fontSize: 12 }}>
          Loading Wicket Royale...
        </div>
      </div>
    );
  }

  if (checkingAuth) {
    return <BatBallLoader message="Starting Wicket Royale..." subMessage="Verifying session and connecting to stadium" />;
  }

  if (maintenance?.enabled && user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
    const endMs = maintenance.endsAt ? new Date(maintenance.endsAt).getTime() : 0;
    const rem = endMs > nowMs ? endMs - nowMs : 0;
    const totalSec = Math.floor(rem / 1000);
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');

    return (
      <div className="stadium-wrap" style={{ justifyContent: 'center', alignItems: 'center', padding: 14 }}>
        <StadiumPitchBackdrop />
        <div style={{ position: 'relative', zIndex: 10, width: 'min(480px, 100%)', display: 'grid', gap: 10 }}>
          <div className="hud-card-gold" style={{ padding: 16, textAlign: 'center' }}>
            <div style={{ fontWeight: 900, fontSize: 18 }}>{maintenance.title}</div>
            <div style={{ fontSize: 22, fontWeight: 900, fontFamily: 'monospace', margin: '10px 0', color: '#b8860b' }}>
              {rem > 0 ? `${hh} : ${mm} : ${ss}` : 'Resuming Shortly'}
            </div>
            <button className="btn btn-green" onClick={checkMaintenance}>Refresh Status</button>
          </div>
          <div className="hud-card-gold" style={{ padding: 12 }}>
            <strong style={{ fontSize: 12 }}>Game News</strong>
            <p style={{ fontSize: 12, margin: '4px 0 0', color: '#1e293b' }}>{maintenance.gameNews}</p>
          </div>
          <div className="hud-card" style={{ padding: 12, borderColor: '#166534' }}>
            <strong style={{ fontSize: 12 }}>Update Info</strong>
            <p style={{ fontSize: 12, margin: '4px 0 0', color: '#1e293b' }}>{maintenance.updateInfo}</p>
          </div>
        </div>
      </div>
    );
  }

  if (startingMatch) {
    return <BatBallLoader message="Preparing Arena..." subMessage={`Setting up ${format === 'T20I' ? 'T20' : format} • ${deckSize} Cards match`} />;
  }

  if (queuedMode) {
    return (
      <>
        <BatBallLoader
          message={queuedMode === 'RANKED' ? `Searching Ranked Opponent... (${waitSec}s)` : `Searching Regular Opponent... (${waitSec}s)`}
          subMessage={`Matching ${format === 'T20I' ? 'T20' : format} • ${deckSize} Cards • Searching for live opponent`}
          onCancel={() => {
            getMobileSocket().emit('matchmaking:cancel');
            void apiFetch('/matches/matchmaking/cancel', { method: 'POST' }).catch(() => {});
            setQueuedMode(null);
          }}
        />
        {errorModal}
      </>
    );
  }

  if (!user || !dash) {
    return (
      <div className="stadium-wrap" style={{ justifyContent: 'center', alignItems: 'center', padding: 14 }}>
        <StadiumPitchBackdrop />
        <form onSubmit={handleAuth} className="hud-card-gold" style={{ position: 'relative', zIndex: 10, width: 'min(340px, 100%)', padding: 16, display: 'grid', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/images/wicket-royale-logo.jpg" alt="" style={{ width: 40, height: 40, borderRadius: 8, border: '1.5px solid #b8860b' }} />
            <div>
              <div style={{ fontWeight: 900, fontSize: 15 }}>WICKET ROYALE</div>
              <div style={{ fontSize: 11, color: '#334155' }}>{authMode === 'LOGIN' ? 'Sign in to enter arena' : 'Create account (5 Starter Cards)'}</div>
            </div>
          </div>
          <input placeholder={authMode === 'LOGIN' ? 'Email or Username' : 'Username'} value={identifier} onChange={(e) => setIdentifier(e.target.value)} required style={{ padding: 8, borderRadius: 6, border: '1px solid #94a3b8', fontSize: 13 }} />
          {authMode === 'REGISTER' && (
            <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ padding: 8, borderRadius: 6, border: '1px solid #94a3b8', fontSize: 13 }} />
          )}
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: 8, borderRadius: 6, border: '1px solid #94a3b8', fontSize: 13 }} />
          {authMode === 'REGISTER' && (
            <div style={{ fontSize: 10, color: '#334155', lineHeight: 1.35 }}>
              Username: 3–24 chars (letters, numbers, _ only). Password: 8+ chars with uppercase, lowercase &amp; number.
            </div>
          )}
          <button type="submit" disabled={busy} className="btn btn-gold">{busy ? 'Please wait...' : authMode === 'LOGIN' ? 'Sign In' : 'Create Account'}</button>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800 }}>
            <span style={{ color: '#166534', cursor: 'pointer' }} onClick={() => setAuthMode(authMode === 'LOGIN' ? 'REGISTER' : 'LOGIN')}>
              {authMode === 'LOGIN' ? 'Create Account' : 'Back to Sign In'}
            </span>
            <span style={{ color: '#166534', cursor: 'pointer' }} onClick={handleGuest}>Play as Guest →</span>
          </div>
        </form>
        {errorModal}
      </div>
    );
  }

  if (match) {
    const isDone = match.state === 'MATCH_COMPLETED';
    const serverNow = Math.max(nowMs + clockOffset.current, match.serverNow);
    // Between rounds the server waits a few seconds: show both cards of the round just played.
    const waiting = match.turnStartedAt > serverNow && !isDone;
    const roundRes = waiting || isDone ? match.lastRoundResult : null;
    const beforeRoundOne = match.tossCompleted && waiting && !match.lastRoundResult;
    const isYourTurn = match.activePlayerId === match.you.userId && !isDone && !waiting && match.tossCompleted;
    const yourCard = roundRes ? (match.isPlayer1 ? roundRes.player1Card : roundRes.player2Card) : match.yourCurrentCard;
    const oppCard = roundRes ? (match.isPlayer1 ? roundRes.player2Card : roundRes.player1Card) : null;
    const turnSec = match.turnDeadlineAt
      ? Math.max(0, Math.ceil((match.turnDeadlineAt - Math.max(serverNow, match.turnStartedAt)) / 1000))
      : null;

    return (
      <div className="stadium-wrap" style={{ paddingBottom: 12 }}>
        <StadiumPitchBackdrop />
        <div style={{ position: 'relative', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 8px', gap: 6 }}>
          <div className="hud-card" style={{ padding: '4px 8px', fontSize: 11, fontWeight: 800 }}>
            {match.you.username}: {(match.you.cardsRemaining ?? 0) + (match.you.cardsWon ?? 0)}
          </div>
          <div className="hud-card-gold" style={{ padding: '4px 8px', fontSize: 11, fontWeight: 900 }}>
            R{match.roundNumber} • {turnSec === null ? 'No limit' : `⏱${turnSec}s`} • Prize {match.prizePileCount ?? 0}
          </div>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <div className="hud-card" style={{ padding: '4px 8px', fontSize: 11, fontWeight: 800 }}>
              {match.opponent.username}: {(match.opponent.cardsRemaining ?? 0) + (match.opponent.cardsWon ?? 0)}
            </div>
            {!isDone && (
              <button
                className="btn btn-red"
                style={{ padding: '4px 7px', fontSize: 10 }}
                onClick={async () => {
                  await apiFetch(`/matches/${match.matchId}/surrender`, { method: 'POST' }).catch(() => {});
                  setMatch(null);
                  void loadDash();
                }}
              >
                Leave
              </button>
            )}
          </div>
        </div>

        {roundRes && (
          <div className="hud-card-gold" style={{ position: 'relative', zIndex: 10, margin: '0 8px 6px', padding: '5px 8px', textAlign: 'center', fontSize: 11, fontWeight: 800, background: '#fef9e7' }}>
            {roundRes.winnerId === match.you.userId
              ? `${COMMENTARY[roundRes.selectedStat]?.win || 'Round Won!'} (+${roundRes.cardsTransferred} Cards)`
              : roundRes.outcome === 'TIE'
              ? `Round Tied! Prize Pile: ${match.prizePileCount}`
              : COMMENTARY[roundRes.selectedStat]?.lose || 'Round Lost to Opponent'}
          </div>
        )}

        {isDone ? (
          <div className="hud-card-gold" style={{ position: 'relative', zIndex: 10, margin: '20px auto', width: 'min(320px, 92%)', padding: 16, textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 10px', fontSize: 18 }}>
              {match.winnerId === match.you.userId ? '🏆 MATCH VICTORY!' : match.winnerId === null ? '🤝 DRAW' : 'MATCH DEFEAT'}
            </h2>
            <button className="btn btn-gold" onClick={() => { setMatch(null); void loadDash(); }}>Return to Lobby</button>
          </div>
        ) : (
          <div className="battle-grid">
            {yourCard && (
              <div className="hud-card-gold" style={{ padding: 7 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <img src={yourCard.artworkUrl || '/images/wicket-royale-logo.jpg'} alt="" style={{ width: 34, height: 42, borderRadius: 4, objectFit: 'cover', border: '1px solid #b8860b' }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {yourCard.playerName}
                    </div>
                    <div style={{ fontSize: 9, color: '#334155', fontWeight: 700 }}>
                      OVR {yourCard.overallRating} • {yourCard.rarity}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'grid', gap: 3 }}>
                  {ARENA_STATS.map((st) => {
                    const val = yourCard.stats?.[st.key];
                    if (val === null || val === undefined) return null;
                    const blocked = match.blockedStat === st.key;
                    return (
                      <button
                        key={st.key}
                        disabled={!isYourTurn || blocked}
                        onClick={() => void playStat(st.key)}
                        style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 6px', fontSize: 10, fontWeight: 800, borderRadius: 4, border: '1px solid #166534', background: roundRes?.selectedStat === st.key ? '#fcd34d' : blocked ? '#fee2e2' : isYourTurn ? '#f0fdf4' : '#f1f5f9', color: '#0f172a', cursor: 'pointer', opacity: blocked ? 0.55 : 1 }}
                      >
                        <span>{st.label}{blocked ? ' (2x)' : ''}</span>
                        <span>{val}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="hud-card" style={{ padding: 8, textAlign: 'center' }}>
              <div style={{ fontWeight: 900, fontSize: 14, color: '#b8860b' }}>VS</div>
              <div style={{ fontSize: 10, fontWeight: 800, marginTop: 4 }}>{isYourTurn ? 'Your Turn!' : roundRes ? 'Result' : 'Opponent...'}</div>
            </div>

            <div className="hud-card" style={{ padding: 7, textAlign: 'center' }}>
              {oppCard ? (
                <div style={{ padding: '10px 2px' }}>
                  <div style={{ fontSize: 11, fontWeight: 900 }}>{oppCard.playerName}</div>
                  <div style={{ fontSize: 10, color: '#334155' }}>OVR {oppCard.overallRating}</div>
                  {roundRes && (
                    <div style={{ fontSize: 13, fontWeight: 900, marginTop: 6 }}>
                      {ARENA_STATS.find((s) => s.key === roundRes.selectedStat)?.label}: {oppCard.stats[roundRes.selectedStat] ?? 'N/A'}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ padding: '24px 4px' }}>
                  <img src="/images/wicket-royale-logo.jpg" alt="" style={{ width: 38, height: 38, borderRadius: 6, border: '1px solid #b8860b' }} />
                  <div style={{ fontSize: 10, fontWeight: 900, color: '#b8860b', marginTop: 4 }}>WICKET ROYALE</div>
                  <div style={{ fontSize: 9, color: '#334155' }}>HIDDEN CARD</div>
                </div>
              )}
            </div>
          </div>
        )}

        {beforeRoundOne && (
          <div className="modal-backdrop">
            <div className="hud-card-gold" style={{ width: 'min(300px, 100%)', padding: 16, textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>{match.tossSide}!</h3>
              <p style={{ fontSize: 12, color: '#334155', margin: 0 }}>
                {match.tossWinnerName} goes first. Round 1 starts in {Math.ceil((match.turnStartedAt - serverNow) / 1000)}.
              </p>
            </div>
          </div>
        )}

        {!match.tossCompleted && !isDone && (
          <div className="modal-backdrop">
            <div className="hud-card-gold" style={{ width: 'min(300px, 100%)', padding: 16, textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>🪙 Coin Toss</h3>
              <p style={{ fontSize: 11, color: '#334155', margin: '0 0 10px' }}>Call Heads or Tails to decide who picks first!</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-gold" style={{ flex: 1 }} onClick={() => void submitToss('HEADS')}>HEADS</button>
                <button className="btn btn-green" style={{ flex: 1 }} onClick={() => void submitToss('TAILS')}>TAILS</button>
              </div>
            </div>
          </div>
        )}
        {errorModal}
      </div>
    );
  }

  const league = getLeague(dash.rating);
  const leagueIdx = RANK_LEAGUES.findIndex((t) => t.slug === league.slug);
  const nextLeague = leagueIdx >= 0 && leagueIdx < RANK_LEAGUES.length - 1 ? RANK_LEAGUES[leagueIdx + 1] : null;
  const unclaimedMilestone = LEVEL_MILESTONES.find((m) => dash.level >= m.level && !(dash.claimedLevelRewards ?? []).includes(m.level));
  const lvlProg = getLevelProgress(dash.xp);

  return (
    <div className="stadium-wrap">
      <StadiumPitchBackdrop />

      <section className="hud-frame">
        {/* TOP ROW */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'grid', gap: 5 }}>
            <button
              onClick={async () => {
                setProfileOpen(true);
                const a = await apiFetch<{ _id: string; title: string; progress: number; targetCount: number; completed: boolean }[]>('/achievements').catch(() => []);
                setAchievements(a);
              }}
              className="hud-card-gold"
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px 5px 6px', cursor: 'pointer', textAlign: 'left' }}
            >
              <div style={{ position: 'relative', width: 32, height: 32, borderRadius: 6, background: '#dcfce7', border: '1.5px solid #166534', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 12 }}>
                {dash.username.slice(0, 2).toUpperCase()}
                <span style={{ position: 'absolute', bottom: -4, right: -4, background: '#fcd34d', border: '1px solid #b8860b', borderRadius: 4, padding: '0 3px', fontSize: 9, fontWeight: 900 }}>
                  {dash.level}
                </span>
              </div>
              <div>
                <div style={{ fontWeight: 900, fontSize: 12 }}>{dash.username}</div>
                <div style={{ fontSize: 10, color: '#0284c7', fontWeight: 700 }}>View Player Profile →</div>
              </div>
            </button>

            <button onClick={() => setLeaguesOpen(true)} className="hud-card" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '4px 9px', cursor: 'pointer', textAlign: 'left' }}>
              <img src={`/images/ranks/${league.slug}.png`} alt="" style={{ width: 24, height: 24, objectFit: 'contain' }} />
              <div>
                <div style={{ fontSize: 9, color: '#334155', fontWeight: 700, textTransform: 'uppercase' }}>Ranked League</div>
                <div style={{ fontSize: 11, fontWeight: 900, color: '#b8860b' }}>{league.name} • {dash.rating}</div>
              </div>
            </button>

            <button
              onClick={async () => {
                const t = await apiFetch<{ _id: string; name: string; status: string; entryFeeCoins: number }[]>('/tournaments').catch(() => []);
                setTournaments(t);
                setTournamentsOpen(true);
              }}
              className="hud-card"
              style={{ padding: '4px 9px', fontSize: 11, fontWeight: 800, cursor: 'pointer', textAlign: 'left' }}
            >
              🏆 Tournaments
            </button>

            {unclaimedMilestone && (
              <button onClick={() => setLevelModalLvl(unclaimedMilestone.level)} className="btn btn-gold" style={{ fontSize: 10, padding: '4px 8px' }}>
                🎉 Level {unclaimedMilestone.level} Reward Ready!
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gap: 5, justifyItems: 'end' }}>
            <div style={{ display: 'flex', gap: 5 }}>
              <div className="hud-card" style={{ padding: '4px 8px', fontSize: 11, fontWeight: 900 }}>
                🪙 {dash.coins} <span style={{ fontSize: 9, color: '#334155' }}>Coins</span>
              </div>
              <div className="hud-card" style={{ padding: '4px 8px', fontSize: 11, fontWeight: 900 }}>
                🏆 {dash.rating} <span style={{ fontSize: 9, color: '#334155' }}>Rating</span>
              </div>
            </div>
            <button
              className="btn btn-gold"
              style={{ padding: '5px 12px', fontSize: 11 }}
              onClick={async () => {
                const p = await apiFetch<{
                  _id: string;
                  name: string;
                  category: string;
                  description: string;
                  costCoins: number;
                  cardsPerPack: number;
                  probabilities: Record<string, number>;
                }[]>('/packs').catch(() => []);
                setPacks(p);
                setOpenedPackCards([]);
                setPacksOpen(true);
              }}
            >
              🛒 Shop &amp; Packs
            </button>
          </div>
        </div>

        {/* ACTIVE MATCH REJOIN */}
        {dash.activeMatch && (
          <div className="hud-card-gold" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 auto', width: 'min(360px, 100%)' }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#166534' }}>ACTIVE MATCH IN PROGRESS</div>
              <div style={{ fontSize: 12, fontWeight: 900 }}>{dash.activeMatch.mode} Battle</div>
            </div>
            <button
              className="btn btn-green"
              onClick={async () => {
                const s = await apiFetch<MatchStateDTO>(`/matches/${dash.activeMatch!.matchId}/state`).catch(() => null);
                if (s) setMatch(s);
              }}
            >
              Rejoin →
            </button>
          </div>
        )}

        {/* BOTTOM ROW */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button onClick={() => setBattleOpen(true)} className="btn btn-gold" style={{ padding: '9px 16px', textAlign: 'left' }}>
              <div style={{ fontSize: 15, fontWeight: 900 }}>⚔️ BATTLE</div>
              <div style={{ fontSize: 9, fontWeight: 700 }}>Regular &amp; Ranked</div>
            </button>
            <button
              onClick={async () => {
                try {
                  const res = await apiFetch<{ coinsAwarded: number }>('/rewards/daily-claim', { method: 'POST' });
                  notify(`Claimed +${res.coinsAwarded} Royale Coins!`);
                  void loadDash();
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Already claimed today');
                }
              }}
              className="hud-card"
              style={{ padding: '6px 9px', cursor: 'pointer', fontSize: 10, fontWeight: 800, textAlign: 'center' }}
            >
              <div>📅</div>
              <div>Daily Pass</div>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              onClick={async () => {
                const [d, c] = await Promise.all([
                  apiFetch<{ _id: string; name: string; format: string; cardIds: string[] }[]>('/decks').catch(() => []),
                  apiFetch<CardDTO[]>('/collection').catch(() => []),
                ]);
                setDecks(d);
                setCollection(c);
                setSelectedDeckIds(c.slice(0, 5).map((x) => x.id));
                setDeckBuilderOpen(true);
              }}
              className="hud-card"
              style={{ padding: '7px 10px', cursor: 'pointer', fontSize: 11, fontWeight: 800 }}
            >
              🗂️ Deck Builder
            </button>
            <button onClick={() => notify('Tactical Potions: Win streaks grant bonus Coins & XP!')} className="quick-circle" style={{ border: '2px solid #0284c7' }}>
              <span>🧪</span>
              <span>Potions</span>
            </button>
            <button
              onClick={async () => {
                const c = await apiFetch<CardDTO[]>('/collection').catch(() => []);
                setCollection(c);
                setCollectionOpen(true);
              }}
              className="quick-circle"
              style={{ border: '2px solid #b8860b' }}
            >
              <span>🃏</span>
              <span>Cards</span>
            </button>
          </div>
        </div>
      </section>

      {/* Battle Selection Drawer */}
      {battleOpen && (
        <div className="modal-backdrop" onClick={() => setBattleOpen(false)}>
          <div className="hud-card-gold" style={{ width: 'min(520px, 100%)', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f8fafc', borderBottom: '1px solid #cbd5e1' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {(['MULTIPLAYER', 'SINGLE_PLAYER', 'PRACTICE'] as const).map((t) => (
                  <button key={t} onClick={() => setBattleTab(t)} className="btn" style={{ padding: '4px 8px', fontSize: 10, background: battleTab === t ? '#fcd34d' : '#fff', borderColor: battleTab === t ? '#b8860b' : '#cbd5e1' }}>
                    {t === 'MULTIPLAYER' ? 'Multiplayer' : t === 'SINGLE_PLAYER' ? 'Single Player' : 'Practice'}
                  </button>
                ))}
              </div>
              <button className="btn btn-red" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => setBattleOpen(false)}>✕</button>
            </div>
            <div style={{ padding: 12, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['T20I', 'ODI', 'TEST'] as const).map((fmt) => (
                    <button key={fmt} onClick={() => setFormat(fmt)} className="btn" style={{ padding: '3px 7px', fontSize: 10, background: format === fmt ? '#fcd34d' : '#fff', borderColor: format === fmt ? '#b8860b' : '#cbd5e1' }}>
                      {fmt === 'T20I' ? 'T20' : fmt}
                    </button>
                  ))}
                </div>
                <select value={deckSize} onChange={(e) => setDeckSize(Number(e.target.value) as 5 | 10 | 15)} style={{ padding: '3px 6px', fontSize: 10, borderRadius: 4, border: '1px solid #94a3b8' }}>
                  <option value={5}>5 Cards</option>
                  <option value={10}>10 Cards</option>
                  <option value={15}>15 Cards</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div className="hud-card" style={{ padding: 10, textAlign: 'center', display: 'grid', gap: 6 }}>
                  <div style={{ fontWeight: 900, fontSize: 13 }}>REGULAR BATTLE</div>
                  <div style={{ fontSize: 10, color: '#334155' }}>Casual / Practice match</div>
                  {battleTab === 'MULTIPLAYER' ? (
                    <button className="btn btn-green" style={{ fontSize: 11 }} onClick={() => startQueue('QUICK_PLAY')}>FIND A MATCH</button>
                  ) : (
                    <button className="btn btn-green" style={{ fontSize: 11 }} onClick={() => void startAI(false)}>FIND A MATCH</button>
                  )}
                </div>
                <div className="hud-card-gold" style={{ padding: 10, textAlign: 'center', display: 'grid', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 9 }}>
                    <span style={{ fontWeight: 800, color: '#b8860b' }}>SEASON 4</span>
                    <div style={{ display: 'flex', border: '1px solid #cbd5e1', borderRadius: 4, overflow: 'hidden' }}>
                      <span onClick={() => setRankedModeType('TEAMS')} style={{ padding: '1px 4px', cursor: 'pointer', background: rankedModeType === 'TEAMS' ? '#fcd34d' : '#fff' }}>Teams</span>
                      <span onClick={() => setRankedModeType('SOLO')} style={{ padding: '1px 4px', cursor: 'pointer', background: rankedModeType === 'SOLO' ? '#fcd34d' : '#fff' }}>Solo</span>
                    </div>
                  </div>
                  <img src={`/images/ranks/${league.slug}.png`} alt="" style={{ width: 32, height: 32, margin: '0 auto', objectFit: 'contain' }} />
                  <div style={{ fontWeight: 900, fontSize: 13 }}>RANKED BATTLE</div>
                  {battleTab === 'MULTIPLAYER' ? (
                    <button className="btn btn-gold" style={{ fontSize: 11 }} onClick={() => startQueue('RANKED')}>FIND RANKED</button>
                  ) : (
                    <button className="btn btn-gold" style={{ fontSize: 11 }} onClick={() => void startAI(true)}>TUTORIAL (5)</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Player Profile Modal */}
      {profileOpen && (
        <div className="modal-backdrop" onClick={() => setProfileOpen(false)}>
          <div className="hud-card-gold" style={{ width: 'min(540px, 100%)', maxHeight: '88dvh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: '#f8fafc', borderBottom: '1px solid #cbd5e1', gap: 4, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {(
                  [
                    ['PROFILE', 'My Profile'],
                    ['STATS', 'Stats & Achievements'],
                    ['TEAMS', 'Teams'],
                    ['SOCIAL', 'Social'],
                    ['INBOX', 'Inbox'],
                    ['SETTINGS', 'Settings'],
                  ] as const
                ).map(([t, lbl]) => (
                  <button
                    key={t}
                    onClick={async () => {
                      setProfileTab(t);
                      if (t === 'SOCIAL' && friends.length === 0) {
                        const f = await apiFetch<{ friends: { _id: string; username: string; level: number }[] }>('/friends').catch(() => ({ friends: [] }));
                        setFriends(f.friends || []);
                      }
                      if (t === 'INBOX' && inbox.length === 0) {
                        const n = await apiFetch<{ _id: string; title: string; body: string }[]>('/notifications').catch(() => []);
                        setInbox(n);
                      }
                    }}
                    className="btn"
                    style={{ padding: '4px 7px', fontSize: 10, background: profileTab === t ? '#fcd34d' : '#fff', borderColor: profileTab === t ? '#b8860b' : '#cbd5e1' }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <button className="btn btn-red" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => setProfileOpen(false)}>✕</button>
            </div>
            <div style={{ padding: 12, display: 'grid', gap: 8 }}>
              {profileTab === 'PROFILE' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                    <div className="hud-card" style={{ padding: 6 }}><div style={{ fontSize: 9, color: '#b8860b', fontWeight: 800 }}>T20I Format</div><div style={{ fontSize: 11, fontWeight: 900 }}>Wins: {dash.wins}</div></div>
                    <div className="hud-card" style={{ padding: 6 }}><div style={{ fontSize: 9, color: '#0284c7', fontWeight: 800 }}>ODI Format</div><div style={{ fontSize: 11, fontWeight: 900 }}>Matches: {dash.totalMatches}</div></div>
                    <div className="hud-card" style={{ padding: 6 }}><div style={{ fontSize: 9, color: '#166534', fontWeight: 800 }}>Test Format</div><div style={{ fontSize: 11, fontWeight: 900 }}>Win Rate: {dash.winRate}%</div></div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div className="hud-card" style={{ padding: 10, display: 'grid', gap: 6 }}>
                      <div style={{ fontWeight: 900, fontSize: 14 }}>{dash.username} (LVL {dash.level})</div>
                      <div style={{ fontSize: 11, color: '#334155' }}>Achievements • {dash.collectionOwned}/{dash.collectionTotal} Cards</div>
                      <div style={{ fontSize: 11, fontWeight: 800 }}>Matches Won in Arena: <span style={{ color: '#b8860b' }}>{dash.wins}</span></div>
                    </div>
                    <div className="hud-card" style={{ padding: 10, display: 'grid', gap: 4, fontSize: 11 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>Team Name: Royal Strikers</strong>
                        <span style={{ color: '#166534', fontWeight: 800, cursor: 'pointer', fontSize: 10 }} onClick={() => { setProfileOpen(false); setLeaguesOpen(true); }}>
                          View Ranked Leagues →
                        </span>
                      </div>
                      <div>Ranked Trophy: <strong style={{ color: '#b8860b' }}>{dash.rating}</strong></div>
                      <div>Ranked Standings: <strong>{league.name}</strong></div>
                      <div>All-Time Best: <strong>{dash.rating}</strong> • Streak: <strong>{dash.currentStreak} Wins</strong></div>
                    </div>
                  </div>
                </>
              )}
              {profileTab === 'STATS' && (
                <div style={{ display: 'grid', gap: 8 }}>
                  <div className="hud-card" style={{ padding: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800 }}>
                      <span>Level {dash.level} Progression (Total XP: {dash.xp})</span>
                      <span>{dash.xp} / {lvlProg.nextXp} XP</span>
                    </div>
                    <div style={{ height: 8, background: '#e2e8f0', borderRadius: 99, margin: '6px 0', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${lvlProg.pct}%`, background: '#166534' }} />
                    </div>
                    <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
                      {LEVEL_MILESTONES.map((m) => {
                        const unlocked = dash.level >= m.level;
                        const claimed = (dash.claimedLevelRewards ?? []).includes(m.level);
                        return (
                          <div key={m.level} className="hud-card" style={{ minWidth: 120, padding: 6, fontSize: 10, background: claimed ? '#ecfdf5' : unlocked ? '#fef9e7' : '#f8fafc' }}>
                            <strong>Lvl {m.level - 1} → {m.level} ({m.xp} XP)</strong>
                            <div style={{ color: '#334155', margin: '3px 0' }}>{m.label}</div>
                            {claimed ? (
                              <span style={{ color: '#166534', fontWeight: 800 }}>Claimed</span>
                            ) : unlocked ? (
                              <button className="btn btn-green" style={{ padding: '2px 6px', fontSize: 9 }} onClick={() => setLevelModalLvl(m.level)}>Claim Reward</button>
                            ) : (
                              <span style={{ color: '#64748b' }}>Locked</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, fontSize: 10 }}>
                    <div className="hud-card" style={{ padding: 6 }}><div>Total Matches</div><strong>{dash.totalMatches}</strong></div>
                    <div className="hud-card" style={{ padding: 6 }}><div>Wins</div><strong>{dash.wins}</strong></div>
                    <div className="hud-card" style={{ padding: 6 }}><div>Losses</div><strong>{dash.losses}</strong></div>
                    <div className="hud-card" style={{ padding: 6 }}><div>Win Rate</div><strong>{dash.winRate}%</strong></div>
                    <div className="hud-card" style={{ padding: 6 }}><div>Current Streak</div><strong>{dash.currentStreak}</strong></div>
                    <div className="hud-card" style={{ padding: 6 }}><div>Best Streak</div><strong>{dash.bestStreak}</strong></div>
                    <div className="hud-card" style={{ padding: 6 }}><div>Ranked Rating</div><strong>{dash.rating}</strong></div>
                    <div className="hud-card" style={{ padding: 6 }}><div>Royale Coins</div><strong>{dash.coins}</strong></div>
                  </div>
                  {achievements.length > 0 && (
                    <div style={{ display: 'grid', gap: 4 }}>
                      {achievements.map((a) => (
                        <div key={a._id} className="hud-card" style={{ padding: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                          <div>
                            <strong>{a.title}</strong>
                            {a.description && <div style={{ fontSize: 10, color: '#334155' }}>{a.description}</div>}
                          </div>
                          <div style={{ textAlign: 'right', fontWeight: 800 }}>
                            {a.rewardCoins ? <div style={{ color: '#b8860b' }}>+{a.rewardCoins}</div> : null}
                            <div>{a.progress}/{a.targetCount}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {profileTab === 'TEAMS' && (
                <div className="hud-card" style={{ padding: 10, fontSize: 12 }}>
                  <strong>Royal Strikers</strong>
                  <div style={{ color: '#334155', marginTop: 4 }}>Active Squad Tier: {league.name} • {dash.rating} Trophies</div>
                </div>
              )}
              {profileTab === 'SOCIAL' && (
                <div style={{ display: 'grid', gap: 5 }}>
                  {friends.length === 0 ? (
                    <div className="hud-card" style={{ padding: 10, fontSize: 12, color: '#334155' }}>No friends added yet.</div>
                  ) : (
                    friends.map((f) => (
                      <div key={f._id} className="hud-card" style={{ padding: 8, display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <strong>{f.username}</strong>
                        <span>LVL {f.level}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
              {profileTab === 'INBOX' && (
                <div style={{ display: 'grid', gap: 5 }}>
                  {inbox.length === 0 ? (
                    <div className="hud-card" style={{ padding: 10, fontSize: 12, color: '#334155' }}>No notifications in inbox.</div>
                  ) : (
                    inbox.map((n) => (
                      <div key={n._id} className="hud-card" style={{ padding: 8, fontSize: 12 }}>
                        <strong>{n.title}</strong>
                        <div style={{ fontSize: 11, color: '#334155' }}>{n.body}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
              {profileTab === 'SETTINGS' && <button className="btn btn-red" onClick={logout}>Sign Out of Wicket Royale</button>}
            </div>
          </div>
        </div>
      )}

      {/* Celebratory Level Up Claim Modal */}
      {levelModalLvl !== null && (
        <div className="modal-backdrop" onClick={() => setLevelModalLvl(null)}>
          <div className="hud-card-gold" style={{ width: 'min(320px, 100%)', padding: 18, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 11, fontWeight: 900, color: '#166534' }}>MILESTONE UNLOCKED</div>
            <h2 style={{ margin: '4px 0', fontSize: 22 }}>🎉 LEVEL UP!</h2>
            <p style={{ fontSize: 12, color: '#334155', margin: '0 0 12px' }}>
              Level {levelModalLvl}: {LEVEL_MILESTONES.find((m) => m.level === levelModalLvl)?.label || 'Reward Ready'}
            </p>
            <button className="btn btn-green" style={{ width: '100%' }} onClick={() => void claimLevelReward(levelModalLvl)}>
              Claim Reward
            </button>
          </div>
        </div>
      )}

      {/* Ranked Leagues Roadmap Modal */}
      {leaguesOpen && (
        <div className="modal-backdrop" onClick={() => setLeaguesOpen(false)}>
          <div className="hud-card-gold" style={{ width: 'min(400px, 100%)', maxHeight: '82dvh', overflowY: 'auto', padding: 14 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong>7 Ranked Leagues Roadmap</strong>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b' }} onClick={() => setLeaguesOpen(false)}>✕</span>
            </div>
            <div className="hud-card" style={{ padding: 8, marginBottom: 8, background: '#fef9e7', fontSize: 11 }}>
              <div><strong>Current:</strong> {league.name} (🏆 {dash.rating})</div>
              <div><strong>Promotion Target:</strong> {nextLeague ? `${nextLeague.min - dash.rating} more trophies for ${nextLeague.name}` : 'Max Tier Reached!'}</div>
            </div>
            {RANK_LEAGUES.map((t) => (
              <div key={t.slug} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 7, border: '1px solid #cbd5e1', borderRadius: 6, marginBottom: 5, background: t.name === league.name ? '#fef9e7' : '#f8fafc' }}>
                <img src={`/images/ranks/${t.slug}.png`} alt="" style={{ width: 26, height: 26, objectFit: 'contain' }} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 12 }}>{t.name}</div>
                  <div style={{ fontSize: 10, color: '#334155' }}>{t.min} – {t.max ?? '∞'} Trophies</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tournaments Modal */}
      {tournamentsOpen && (
        <div className="modal-backdrop" onClick={() => setTournamentsOpen(false)}>
          <div className="hud-card-gold" style={{ width: 'min(380px, 100%)', maxHeight: '80dvh', overflowY: 'auto', padding: 14 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong>Tournaments</strong>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b' }} onClick={() => setTournamentsOpen(false)}>✕</span>
            </div>
            {tournaments.length === 0 ? (
              <div style={{ fontSize: 12, color: '#334155' }}>No active tournaments right now.</div>
            ) : (
              tournaments.map((t) => (
                <div key={t._id} className="hud-card" style={{ padding: 8, marginBottom: 6, fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{t.name}</strong>
                    <div style={{ fontSize: 10, color: '#334155' }}>{t.status} • Entry: {t.entryFeeCoins} 🪙</div>
                  </div>
                  <button
                    className="btn btn-gold"
                    style={{ fontSize: 10, padding: '4px 8px' }}
                    onClick={async () => {
                      try {
                        await apiFetch(`/tournaments/${t._id}/join`, { method: 'POST' });
                        notify(`Joined ${t.name}!`);
                        void loadDash();
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : 'Unable to join tournament');
                      }
                    }}
                  >
                    Join
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Deck Builder Modal */}
      {deckBuilderOpen && (
        <div className="modal-backdrop" onClick={() => setDeckBuilderOpen(false)}>
          <div className="hud-card-gold" style={{ width: 'min(420px, 100%)', maxHeight: '84dvh', overflowY: 'auto', padding: 14, display: 'grid', gap: 8 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>🗂️ Deck Builder ({selectedDeckIds.length} Selected)</strong>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b' }} onClick={() => setDeckBuilderOpen(false)}>✕</span>
            </div>
            {decks.length > 0 && (
              <div style={{ display: 'grid', gap: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 800 }}>Saved Decks:</div>
                {decks.map((d) => (
                  <div key={d._id} className="hud-card" style={{ padding: 6, fontSize: 11, display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{d.name} ({d.format})</strong>
                    <span>{d.cardIds.length} Cards</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={newDeckName} onChange={(e) => setNewDeckName(e.target.value)} placeholder="Deck Name" style={{ flex: 1, padding: 6, borderRadius: 6, border: '1px solid #94a3b8', fontSize: 12 }} />
              <button
                className="btn btn-green"
                style={{ fontSize: 11 }}
                onClick={async () => {
                  try {
                    await apiFetch('/decks', {
                      method: 'POST',
                      body: JSON.stringify({ name: newDeckName, format, cardIds: selectedDeckIds }),
                    });
                    notify('Deck saved!');
                    const d = await apiFetch<{ _id: string; name: string; format: string; cardIds: string[] }[]>('/decks').catch(() => []);
                    setDecks(d);
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Select at least 5 cards to save deck');
                  }
                }}
              >
                Save Deck
              </button>
            </div>
            <div style={{ display: 'grid', gap: 4 }}>
              {collection.map((c) => {
                const picked = selectedDeckIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    onClick={() =>
                      setSelectedDeckIds((prev) =>
                        prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                      )
                    }
                    className="hud-card"
                    style={{ padding: 6, fontSize: 11, display: 'flex', justifyContent: 'space-between', cursor: 'pointer', background: picked ? '#ecfdf5' : '#fff', borderColor: picked ? '#166534' : '#cbd5e1' }}
                  >
                    <span><strong>{c.playerName}</strong> ({c.format} • {c.rarity})</span>
                    <span>{picked ? '✓ In Deck' : '+ Add'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Collection Modal */}
      {collectionOpen && (
        <div className="modal-backdrop" onClick={() => setCollectionOpen(false)}>
          <div className="hud-card-gold" style={{ width: 'min(380px, 100%)', maxHeight: '80dvh', overflowY: 'auto', padding: 14 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong>Your Owned Cards ({collection.length})</strong>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b' }} onClick={() => setCollectionOpen(false)}>✕</span>
            </div>
            {collection.map((c) => (
              <div key={c.id} style={{ padding: 7, border: '1px solid #cbd5e1', borderRadius: 6, marginBottom: 5 }}>
                <div style={{ fontWeight: 800, fontSize: 12 }}>{c.playerName} • OVR {c.overallRating}</div>
                <div style={{ fontSize: 10, color: '#334155' }}>{c.countryCode} • {c.format} • {c.rarity}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upgraded Shop & Packs Modal */}
      {packsOpen && (
        <div className="modal-backdrop" onClick={() => setPacksOpen(false)}>
          <div className="hud-card-gold" style={{ width: 'min(520px, 100%)', maxHeight: '88dvh', overflowY: 'auto', padding: 14, display: 'grid', gap: 10 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: 15 }}>🛒 Virtual Card Packs</strong>
                <div style={{ fontSize: 11, color: '#334155' }}>Balance: <strong>🪙 {dash.coins} Coins</strong></div>
              </div>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b', fontSize: 16 }} onClick={() => setPacksOpen(false)}>✕</span>
            </div>

            {openedPackCards.length > 0 && (
              <div className="hud-card-gold" style={{ padding: 10, background: '#ecfdf5', borderColor: '#166534' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ fontSize: 13, color: '#166534' }}>🎉 Pack Reveal! ({openedPackCards.length} Cards Added)</strong>
                  <span style={{ fontSize: 11, fontWeight: 800, cursor: 'pointer', color: '#334155' }} onClick={() => setOpenedPackCards([])}>Clear</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))', gap: 6 }}>
                  {openedPackCards.map((c, idx) => (
                    <div key={`${c.id}-${idx}`} className="hud-card" style={{ padding: 6, fontSize: 10 }}>
                      <div style={{ fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.playerName}</div>
                      <div style={{ color: '#b8860b', fontWeight: 800 }}>OVR {c.overallRating} • {c.rarity}</div>
                      <div style={{ color: '#334155' }}>{c.countryCode} • {c.format}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
              {packs.map((p) => (
                <div key={p._id} className="hud-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 9, fontWeight: 900, color: '#b8860b', textTransform: 'uppercase' }}>{p.category} • {p.cardsPerPack} Cards</div>
                    <div style={{ fontWeight: 900, fontSize: 14, marginTop: 2 }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: '#334155', marginTop: 3 }}>{p.description}</div>
                    {p.probabilities && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                        {Object.entries(p.probabilities)
                          .filter(([, pct]) => pct > 0)
                          .map(([rar, pct]) => (
                            <span key={rar} style={{ fontSize: 9, fontWeight: 800, padding: '1px 5px', borderRadius: 4, background: '#f1f5f9', border: '1px solid #cbd5e1' }}>
                              {rar}: {pct}%
                            </span>
                          ))}
                      </div>
                    )}
                  </div>
                  <button
                    className="btn btn-gold"
                    disabled={openingPackId === p._id || dash.coins < p.costCoins}
                    style={{ width: '100%', fontSize: 12 }}
                    onClick={async () => {
                      setOpeningPackId(p._id);
                      try {
                        const res = await apiFetch<{ balance: number; cards: CardDTO[] }>(`/packs/${p._id}/open`, {
                          method: 'POST',
                          headers: { 'x-idempotency-key': `${p._id}-${Date.now()}` },
                        });
                        setOpenedPackCards(res.cards);
                        await loadDash();
                        notify(`Opened ${p.name}! ${res.cards.length} cards added.`);
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : 'Could not open pack');
                      } finally {
                        setOpeningPackId(null);
                      }
                    }}
                  >
                    {openingPackId === p._id ? 'Opening...' : `Open Pack (${p.costCoins} 🪙)`}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="hud-card" style={{ position: 'fixed', bottom: 14, right: 14, zIndex: 90, padding: '8px 12px', borderColor: '#166534', background: '#ecfdf5', fontSize: 12, fontWeight: 800 }}>
          {toastMsg}
        </div>
      )}

      {errorModal}
    </div>
  );
}
