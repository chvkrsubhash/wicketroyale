import React, { useCallback, useEffect, useState } from 'react';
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
  username: string;
  level: number;
  xp: number;
  coins: number;
  rating: number;
  rankTier: string;
  wins: number;
  totalMatches: number;
  collectionOwned: number;
}

interface CardDTO {
  id: string;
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
  roundNumber: number;
  activePlayerId: string;
  tossCompleted: boolean;
  prizePileCount: number;
  winnerId: string | null;
  you: { userId: string; username: string; deckCount: number; wonCount: number };
  opponent: { userId: string; username: string; deckCount: number; wonCount: number };
  yourCurrentCard: CardDTO | null;
  revealedOpponentCard: CardDTO | null;
  lastRoundResult: {
    selectedStat: string;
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
};

function getLeague(rating: number) {
  return RANK_LEAGUES.find((t) => rating >= t.min && (t.max === null || rating <= t.max)) ?? RANK_LEAGUES[0];
}

export default function App() {
  const [opening, setOpening] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [dash, setDash] = useState<DashboardDTO | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const [battleOpen, setBattleOpen] = useState(false);
  const [leaguesOpen, setLeaguesOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [packsOpen, setPacksOpen] = useState(false);
  const [collection, setCollection] = useState<CardDTO[]>([]);
  const [packs, setPacks] = useState<{ _id: string; name: string; priceCoins: number }[]>([]);

  const [queuedMode, setQueuedMode] = useState<'QUICK_PLAY' | 'RANKED' | null>(null);
  const [waitSec, setWaitSec] = useState(0);
  const [match, setMatch] = useState<MatchStateDTO | null>(null);

  const loadDash = useCallback(async () => {
    const d = await apiFetch<DashboardDTO>('/users/me/dashboard');
    setDash(d);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setOpening(false), 2300);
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
      }
    })();
    return () => clearTimeout(t);
  }, [loadDash]);

  useEffect(() => {
    if (!queuedMode) return;
    const id = setInterval(() => setWaitSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [queuedMode]);

  useEffect(() => {
    if (!match) return;
    const sock = getMobileSocket();
    sock.emit('match:join', { matchId: match.matchId });
    const onState = (next: MatchStateDTO) => {
      if (next.matchId === match.matchId) setMatch(next);
    };
    sock.on('match:state', onState);
    return () => {
      sock.off('match:state', onState);
    };
  }, [match?.matchId]);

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
  }

  async function startPractice() {
    setBattleOpen(false);
    try {
      const m = await apiFetch<MatchStateDTO>('/matches/practice', {
        method: 'POST',
        body: JSON.stringify({ format: 'T20I', deckSize: 5, difficulty: 'MEDIUM' }),
      });
      setMatch(m);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start match');
    }
  }

  function startQueue(mode: 'QUICK_PLAY' | 'RANKED') {
    setBattleOpen(false);
    const sock = getMobileSocket();
    setWaitSec(0);
    setQueuedMode(mode);
    const onFound = async ({ matchId }: { matchId: string }) => {
      sock.off('matchmaking:found', onFound);
      setQueuedMode(null);
      const state = await apiFetch<MatchStateDTO>(`/matches/${matchId}/state`);
      setMatch(state);
    };
    sock.on('matchmaking:found', onFound);
    sock.emit('matchmaking:join', { mode, format: 'T20I', deckSize: 5 }, (ack?: { ok: boolean; error?: string }) => {
      if (ack && !ack.ok) {
        setQueuedMode(null);
        setErrorMsg(ack.error || 'Unable to join queue');
      }
    });
  }

  async function submitToss(choice: 'HEADS' | 'TAILS') {
    if (!match) return;
    const updated = await apiFetch<MatchStateDTO>(`/matches/${match.matchId}/toss`, {
      method: 'POST',
      body: JSON.stringify({ choice }),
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
      body: JSON.stringify({ stat }),
    }).catch((err) => {
      setErrorMsg(err.message);
      return null;
    });
    if (updated) {
      setMatch(updated);
      if (updated.state === 'MATCH_COMPLETED') await loadDash();
    }
  }

  const errorModal = errorMsg && (
    <div className="error-backdrop" onClick={() => setErrorMsg(null)}>
      <div className="error-rect" onClick={(e) => e.stopPropagation()}>
        <div style={{ fontWeight: 900, color: '#991b1b', fontSize: 18, marginBottom: 6 }}>! Notice</div>
        <p style={{ fontSize: 13, margin: '0 0 14px' }}>{errorMsg}</p>
        <button className="btn btn-red" onClick={() => setErrorMsg(null)}>Dismiss</button>
      </div>
    </div>
  );

  if (opening) {
    return (
      <div className="opening-screen">
        <img
          src="/images/wicket-royale-logo.jpg"
          alt="Wicket Royale"
          style={{ width: 74, height: 74, borderRadius: 14, border: '2px solid #b8860b', objectFit: 'cover' }}
        />
        <div className="card-panel" style={{ padding: '10px 18px', fontWeight: 900, fontSize: 13 }}>
          Loading Wicket Royale Mobile...
        </div>
      </div>
    );
  }

  if (!user || !dash) {
    return (
      <div className="stadium-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <form onSubmit={handleAuth} className="card-panel" style={{ width: 'min(360px, 100%)', padding: 18, display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/images/wicket-royale-logo.jpg" alt="" style={{ width: 42, height: 42, borderRadius: 8, border: '1.5px solid #b8860b' }} />
            <div>
              <div style={{ fontWeight: 900, fontSize: 16 }}>WICKET ROYALE MOBILE</div>
              <div style={{ fontSize: 12, color: '#334155' }}>{authMode === 'LOGIN' ? 'Sign in to play' : 'Register (5 Starter Cards)'}</div>
            </div>
          </div>

          <input
            placeholder={authMode === 'LOGIN' ? 'Email or Username' : 'Username'}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            style={{ padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
          />
          {authMode === 'REGISTER' && (
            <input
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
            />
          )}
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: 10, borderRadius: 6, border: '1px solid #94a3b8' }}
          />
          <button type="submit" disabled={busy} className="btn btn-gold">
            {busy ? 'Please wait...' : authMode === 'LOGIN' ? 'Sign In' : 'Create Account'}
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800 }}>
            <span style={{ color: '#166534', cursor: 'pointer' }} onClick={() => setAuthMode(authMode === 'LOGIN' ? 'REGISTER' : 'LOGIN')}>
              {authMode === 'LOGIN' ? 'Create Account' : 'Back to Sign In'}
            </span>
            <span style={{ color: '#166534', cursor: 'pointer' }} onClick={handleGuest}>
              Play as Guest →
            </span>
          </div>
        </form>
        {errorModal}
      </div>
    );
  }

  if (queuedMode) {
    return (
      <div className="stadium-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <div className="card-panel" style={{ padding: 20, textAlign: 'center', width: 'min(340px, 100%)' }}>
          <div className="wr-cricket">
            <span className="wr-stumps"><i /><i /><i /></span>
            <span className="wr-bat" />
            <span className="wr-ball" />
          </div>
          <div style={{ fontWeight: 900, fontSize: 16 }}>
            {queuedMode === 'RANKED' ? 'Searching Ranked Match...' : 'Searching Regular Match...'}
          </div>
          <div style={{ fontSize: 12, color: '#334155', margin: '4px 0 12px' }}>
            Elapsed: {waitSec}s • T20I • 5 Cards
          </div>
          <button
            className="btn btn-red"
            onClick={() => {
              getMobileSocket().emit('matchmaking:cancel');
              setQueuedMode(null);
            }}
          >
            Cancel Queue
          </button>
        </div>
        {errorModal}
      </div>
    );
  }

  if (match) {
    const isDone = match.state === 'MATCH_COMPLETED';
    const isYourTurn = match.activePlayerId === match.you.userId && !isDone;
    const roundRes = match.lastRoundResult;

    return (
      <div className="stadium-bg" style={{ paddingBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', gap: 6 }}>
          <div className="card-panel" style={{ padding: '4px 8px', fontSize: 11, fontWeight: 800 }}>
            {match.you.username}: {match.you.deckCount + match.you.wonCount}
          </div>
          <div className="card-panel" style={{ padding: '4px 8px', fontSize: 11, fontWeight: 900 }}>
            R{match.roundNumber} • Prize {match.prizePileCount}
          </div>
          <div className="card-panel" style={{ padding: '4px 8px', fontSize: 11, fontWeight: 800 }}>
            {match.opponent.username}: {match.opponent.deckCount + match.opponent.wonCount}
          </div>
        </div>

        {roundRes && (
          <div className="card-panel" style={{ margin: '0 8px 6px', padding: '6px 10px', textAlign: 'center', fontSize: 12, fontWeight: 800, background: '#fef9e7' }}>
            {roundRes.winnerId === match.you.userId
              ? `${COMMENTARY[roundRes.selectedStat]?.win || 'Round Won!'} (+${roundRes.cardsTransferred})`
              : roundRes.outcome === 'TIE'
              ? `Round Tied! Prize: ${match.prizePileCount}`
              : COMMENTARY[roundRes.selectedStat]?.lose || 'Round Lost'}
          </div>
        )}

        {isDone ? (
          <div className="card-panel" style={{ margin: '20px auto', width: 'min(340px, 92%)', padding: 18, textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 10px', fontSize: 20 }}>
              {match.winnerId === match.you.userId ? '🏆 MATCH VICTORY!' : match.winnerId === null ? '🤝 DRAW' : 'MATCH DEFEAT'}
            </h2>
            <button className="btn btn-gold" onClick={() => { setMatch(null); void loadDash(); }}>
              Return to Lobby
            </button>
          </div>
        ) : (
          <div className="battle-grid">
            {/* Compact Your Card */}
            {match.yourCurrentCard && (
              <div className="card-panel" style={{ padding: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {match.yourCurrentCard.playerName}
                </div>
                <div style={{ fontSize: 10, color: '#334155', marginBottom: 6 }}>
                  OVR {match.yourCurrentCard.overallRating} • {match.yourCurrentCard.rarity}
                </div>
                <div style={{ display: 'grid', gap: 4 }}>
                  {ARENA_STATS.map((st) => {
                    const val = match.yourCurrentCard?.stats?.[st.key];
                    return (
                      <button
                        key={st.key}
                        disabled={!isYourTurn || val === null || val === undefined}
                        onClick={() => void playStat(st.key)}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '4px 6px',
                          fontSize: 11,
                          fontWeight: 800,
                          borderRadius: 4,
                          border: '1px solid #166534',
                          background: isYourTurn ? '#f0fdf4' : '#f1f5f9',
                          color: '#0f172a',
                        }}
                      >
                        <span>{st.label}</span>
                        <span>{val ?? 'N/A'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Center VS */}
            <div className="card-panel" style={{ padding: 8, textAlign: 'center' }}>
              <div style={{ fontWeight: 900, fontSize: 15, color: '#b8860b' }}>VS</div>
              <div style={{ fontSize: 11, fontWeight: 800, marginTop: 4 }}>
                {isYourTurn ? 'Your Turn!' : 'Opponent...'}
              </div>
            </div>

            {/* Compact Opponent Card */}
            <div className="card-panel" style={{ padding: 8, textAlign: 'center' }}>
              {match.revealedOpponentCard ? (
                <>
                  <div style={{ fontSize: 12, fontWeight: 900 }}>{match.revealedOpponentCard.playerName}</div>
                  <div style={{ fontSize: 10, color: '#334155' }}>OVR {match.revealedOpponentCard.overallRating}</div>
                </>
              ) : (
                <div style={{ padding: '26px 4px' }}>
                  <img src="/images/wicket-royale-logo.jpg" alt="" style={{ width: 40, height: 40, borderRadius: 8 }} />
                  <div style={{ fontSize: 11, fontWeight: 800, marginTop: 6 }}>Hidden Card</div>
                </div>
              )}
            </div>
          </div>
        )}

        {!match.tossCompleted && !isDone && (
          <div className="error-backdrop">
            <div className="card-panel" style={{ width: 'min(320px, 100%)', padding: 18, textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 6px' }}>🪙 Coin Toss</h3>
              <p style={{ fontSize: 12, color: '#334155', margin: '0 0 12px' }}>Call Heads or Tails to begin!</p>
              <div style={{ display: 'flex', gap: 10 }}>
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

  return (
    <div className="stadium-bg" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'grid', gap: 6 }}>
          <div className="card-panel" style={{ padding: '6px 12px', fontWeight: 900, fontSize: 13 }}>
            LVL {dash.level} • {dash.username}
          </div>
          <button
            className="card-panel"
            onClick={() => setLeaguesOpen(true)}
            style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 800, fontSize: 12 }}
          >
            <img src={`/images/ranks/${league.slug}.png`} alt="" style={{ width: 24, height: 24, objectFit: 'contain' }} />
            <span>{league.name} • {dash.rating}</span>
          </button>
        </div>

        <div style={{ display: 'grid', gap: 6, justifyItems: 'end' }}>
          <div className="card-panel" style={{ padding: '6px 12px', fontWeight: 900, fontSize: 13 }}>
            🪙 {dash.coins} Coins • 🏆 {dash.rating}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-gold"
              onClick={async () => {
                const p = await apiFetch<{ _id: string; name: string; priceCoins: number }[]>('/packs').catch(() => []);
                setPacks(p);
                setPacksOpen(true);
              }}
            >
              Shop & Packs
            </button>
            <button
              className="btn btn-green"
              onClick={async () => {
                const c = await apiFetch<CardDTO[]>('/collection').catch(() => []);
                setCollection(c);
                setCollectionOpen(true);
              }}
            >
              Cards ({dash.collectionOwned})
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
        <button className="btn btn-gold" style={{ fontSize: 16, padding: '12px 20px' }} onClick={() => setBattleOpen(true)}>
          ⚔️ BATTLE (5 Cards)
        </button>
        <button className="btn" onClick={logout}>Sign Out</button>
      </div>

      {battleOpen && (
        <div className="error-backdrop" onClick={() => setBattleOpen(false)}>
          <div className="card-panel" style={{ width: 'min(360px, 100%)', padding: 18, display: 'grid', gap: 10 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Select Battle Mode</strong>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b' }} onClick={() => setBattleOpen(false)}>✕</span>
            </div>
            <button className="btn btn-green" onClick={() => startQueue('QUICK_PLAY')}>Regular Battle (Find Match)</button>
            <button className="btn btn-gold" onClick={() => startQueue('RANKED')}>Ranked Battle ({league.name})</button>
            <button className="btn" onClick={() => void startPractice()}>Practice vs AI (5 Cards)</button>
          </div>
        </div>
      )}

      {leaguesOpen && (
        <div className="error-backdrop" onClick={() => setLeaguesOpen(false)}>
          <div className="card-panel" style={{ width: 'min(380px, 100%)', maxHeight: '80dvh', overflowY: 'auto', padding: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <strong>7 Ranked Leagues</strong>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b' }} onClick={() => setLeaguesOpen(false)}>✕</span>
            </div>
            {RANK_LEAGUES.map((t) => (
              <div key={t.slug} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 8, border: '1px solid #cbd5e1', borderRadius: 6, marginBottom: 6, background: t.name === league.name ? '#fef9e7' : '#f8fafc' }}>
                <img src={`/images/ranks/${t.slug}.png`} alt="" style={{ width: 28, height: 28, objectFit: 'contain' }} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>{t.name}</div>
                  <div style={{ fontSize: 11, color: '#334155' }}>{t.min} – {t.max ?? '∞'} Trophies</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {collectionOpen && (
        <div className="error-backdrop" onClick={() => setCollectionOpen(false)}>
          <div className="card-panel" style={{ width: 'min(380px, 100%)', maxHeight: '80dvh', overflowY: 'auto', padding: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <strong>Your Cards ({collection.length})</strong>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b' }} onClick={() => setCollectionOpen(false)}>✕</span>
            </div>
            {collection.map((c) => (
              <div key={c.id} style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 6, marginBottom: 6 }}>
                <div style={{ fontWeight: 800, fontSize: 13 }}>{c.playerName} • OVR {c.overallRating}</div>
                <div style={{ fontSize: 11, color: '#334155' }}>{c.countryCode} • {c.format} • {c.rarity}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {packsOpen && (
        <div className="error-backdrop" onClick={() => setPacksOpen(false)}>
          <div className="card-panel" style={{ width: 'min(380px, 100%)', maxHeight: '80dvh', overflowY: 'auto', padding: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <strong>Card Packs (Coins: {dash.coins})</strong>
              <span style={{ cursor: 'pointer', fontWeight: 900, color: '#991b1b' }} onClick={() => setPacksOpen(false)}>✕</span>
            </div>
            {packs.map((p) => (
              <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 8, border: '1px solid #cbd5e1', borderRadius: 6, marginBottom: 6 }}>
                <strong style={{ fontSize: 13 }}>{p.name}</strong>
                <button
                  className="btn btn-gold"
                  onClick={async () => {
                    try {
                      const res = await apiFetch<{ cards: CardDTO[] }>(`/packs/${p._id}/open`, { method: 'POST' });
                      await loadDash();
                      setPacksOpen(false);
                      setErrorMsg(`Unlocked: ${res.cards.map((c) => `${c.playerName} (${c.rarity})`).join(', ')}`);
                    } catch (err) {
                      setErrorMsg(err instanceof Error ? err.message : 'Could not open pack');
                    }
                  }}
                >
                  Open ({p.priceCoins})
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {errorModal}
    </div>
  );
}
