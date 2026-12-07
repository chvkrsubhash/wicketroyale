import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  ImageBackground,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiFetch, getAccessToken, getMobileSocket, setAccessToken } from './src/api';
import { ARENA_STATS, getClashCommentary, getRankLeague, RANK_LEAGUES } from './src/constants';
import { CricketLoaderAnimation } from './src/CricketLoaderAnimation';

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
  stats: Record<string, number | null>;
}

interface MatchStateDTO {
  matchId: string;
  mode: string;
  state: string;
  roundNumber: number;
  activePlayerId: string;
  tossCompleted: boolean;
  tossWinnerName: string;
  prizePileCount: number;
  winnerId: string | null;
  you: { userId: string; username: string; deckCount: number; wonCount: number };
  opponent: { userId: string; username: string; deckCount: number; wonCount: number };
  yourCurrentCard: CardDTO | null;
  lastRoundResult: {
    selectedStat: string;
    outcome: string;
    winnerId: string | null;
    cardsTransferred: number;
  } | null;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [openingDone, setOpeningDone] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1.08)).current;
  const [user, setUser] = useState<AuthUser | null>(null);
  const [dash, setDash] = useState<DashboardDTO | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auth form
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Modals & Matchmaking
  const [battleOpen, setBattleOpen] = useState(false);
  const [leaguesOpen, setLeaguesOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [packsOpen, setPacksOpen] = useState(false);
  const [collection, setCollection] = useState<CardDTO[]>([]);
  const [packs, setPacks] = useState<{ _id: string; name: string; priceCoins: number }[]>([]);
  const [queuedMode, setQueuedMode] = useState<'QUICK_PLAY' | 'RANKED' | null>(null);
  const [waitSec, setWaitSec] = useState(0);

  // Active Match
  const [match, setMatch] = useState<MatchStateDTO | null>(null);
  const [tossBusy, setTossBusy] = useState(false);
  const [moveBusy, setMoveBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    const d = await apiFetch<DashboardDTO>('/users/me/dashboard');
    setDash(d);
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 2200,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => setOpeningDone(true), 2200);
    return () => clearTimeout(timer);
  }, [fadeAnim, scaleAnim]);

  useEffect(() => {
    (async () => {
      try {
        const token = await getAccessToken();
        if (token) {
          const me = await apiFetch<{ user: AuthUser | null }>('/auth/me');
          if (me?.user) {
            setUser(me.user);
            await loadDashboard();
          }
        }
      } catch {
        await setAccessToken(null);
      } finally {
        setBooting(false);
      }
    })();
  }, [loadDashboard]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 2200,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => setOpeningDone(true), 2200);
    return () => clearTimeout(timer);
  }, [fadeAnim, scaleAnim]);

  useEffect(() => {
    if (!queuedMode) return;
    const id = setInterval(() => setWaitSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [queuedMode]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 2200,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => setOpeningDone(true), 2200);
    return () => clearTimeout(timer);
  }, [fadeAnim, scaleAnim]);

  useEffect(() => {
    if (!match) return;
    let active = true;
    (async () => {
      const sock = await getMobileSocket();
      sock.emit('match:join', { matchId: match.matchId });
      const onState = (next: MatchStateDTO) => {
        if (active && next.matchId === match.matchId) setMatch(next);
      };
      sock.on('match:state', onState);
      return () => {
        sock.off('match:state', onState);
      };
    })();
    return () => {
      active = false;
    };
  }, [match?.matchId]);

  async function handleAuthSubmit() {
    setAuthBusy(true);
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
      await setAccessToken(res.accessToken);
      setUser(res.user);
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGuest() {
    setAuthBusy(true);
    try {
      const res = await apiFetch<{ user: AuthUser; accessToken: string }>('/auth/guest', {
        method: 'POST',
      });
      await setAccessToken(res.accessToken);
      setUser(res.user);
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Guest sign-in failed');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    await setAccessToken(null);
    setUser(null);
    setDash(null);
    setMatch(null);
  }

  async function startPractice5() {
    setBattleOpen(false);
    try {
      const m = await apiFetch<MatchStateDTO>('/matches/practice', {
        method: 'POST',
        body: JSON.stringify({ format: 'T20I', deckSize: 5, difficulty: 'MEDIUM' }),
      });
      setMatch(m);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not start match');
    }
  }

  async function startMultiplayerQueue(mode: 'QUICK_PLAY' | 'RANKED') {
    setBattleOpen(false);
    try {
      const sock = await getMobileSocket();
      setWaitSec(0);
      setQueuedMode(mode);
      const onFound = async ({ matchId }: { matchId: string }) => {
        sock.off('matchmaking:found', onFound);
        setQueuedMode(null);
        const state = await apiFetch<MatchStateDTO>(`/matches/${matchId}/state`);
        setMatch(state);
      };
      sock.on('matchmaking:found', onFound);
      sock.emit(
        'matchmaking:join',
        { mode, format: 'T20I', deckSize: 5 },
        (ack?: { ok: boolean; error?: string }) => {
          if (ack && !ack.ok) {
            setQueuedMode(null);
            setErrorMsg(ack.error || 'Unable to join queue');
          }
        }
      );
    } catch (err) {
      setQueuedMode(null);
      setErrorMsg(err instanceof Error ? err.message : 'Matchmaking error');
    }
  }

  async function cancelQueue() {
    const sock = await getMobileSocket().catch(() => null);
    sock?.emit('matchmaking:cancel');
    setQueuedMode(null);
    setWaitSec(0);
  }

  async function submitToss(choice: 'HEADS' | 'TAILS') {
    if (!match) return;
    setTossBusy(true);
    try {
      const updated = await apiFetch<MatchStateDTO>(`/matches/${match.matchId}/toss`, {
        method: 'POST',
        body: JSON.stringify({ choice }),
      });
      setMatch(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Toss failed');
    } finally {
      setTossBusy(false);
    }
  }

  async function playStat(statKey: string) {
    if (!match || moveBusy) return;
    setMoveBusy(true);
    try {
      const updated = await apiFetch<MatchStateDTO>(`/matches/${match.matchId}/select`, {
        method: 'POST',
        body: JSON.stringify({ statKey }),
      });
      setMatch(updated);
      if (updated.state === 'MATCH_COMPLETED') {
        await loadDashboard();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Move failed');
    } finally {
      setMoveBusy(false);
    }
  }

  async function openCollectionModal() {
    try {
      const cards = await apiFetch<CardDTO[]>('/collection');
      setCollection(cards);
      setCollectionOpen(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load collection');
    }
  }

  async function openPacksModal() {
    try {
      const p = await apiFetch<{ _id: string; name: string; priceCoins: number }[]>('/packs');
      setPacks(p);
      setPacksOpen(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load packs');
    }
  }

  async function buyPack(packId: string) {
    try {
      const res = await apiFetch<{ cards: CardDTO[] }>(`/packs/${packId}/open`, { method: 'POST' });
      await loadDashboard();
      setPacksOpen(false);
      setErrorMsg(`Unlocked ${res.cards.map((c) => `${c.playerName} (${c.rarity})`).join(', ')}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open pack');
    }
  }

  if (booting || !openingDone) {
    return (
      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
        <ImageBackground
          source={require('./assets/loading-screen.jpg')}
          resizeMode="cover"
          style={styles.loaderBg}
        >
          <StatusBar style="light" />
          <View style={styles.loaderBottomCard}>
            <ActivityIndicator size="small" color="#B8860B" />
            <Text style={styles.boldDark}>Loading Wicket Royale...</Text>
          </View>
        </ImageBackground>
      </Animated.View>
    );
  }

  // AUTH SCREEN
  if (!user || !dash) {
    return (
      <SafeAreaView style={styles.stadiumBgCenter}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.authScroll}>
          <View style={styles.authCard}>
            <Text style={styles.brandBadge}>WICKET ROYALE MOBILE</Text>
            <Text style={styles.titleText}>
              {authMode === 'LOGIN' ? 'Sign In to Play' : 'Create Player Account'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder={authMode === 'LOGIN' ? 'Email or Username' : 'Username'}
              placeholderTextColor="#475569"
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
            />
            {authMode === 'REGISTER' && (
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#475569"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
              />
            )}
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#475569"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <TouchableOpacity style={styles.btnGold} onPress={handleAuthSubmit} disabled={authBusy}>
              <Text style={styles.btnText}>
                {authBusy ? 'Please wait...' : authMode === 'LOGIN' ? 'Sign In' : 'Register (5 Starter Cards)'}
              </Text>
            </TouchableOpacity>

            <View style={styles.rowBetween}>
              <TouchableOpacity
                onPress={() => setAuthMode(authMode === 'LOGIN' ? 'REGISTER' : 'LOGIN')}
              >
                <Text style={styles.linkText}>
                  {authMode === 'LOGIN' ? 'Create Account' : 'Back to Sign In'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleGuest} disabled={authBusy}>
                <Text style={styles.linkText}>Play as Guest →</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
        {renderErrorModal(errorMsg, () => setErrorMsg(null))}
      </SafeAreaView>
    );
  }

  // MATCHMAKING ANIMATION OVERLAY
  if (queuedMode) {
    return (
      <ImageBackground
        source={require('./assets/loading-screen.jpg')}
        resizeMode="cover"
        style={styles.loaderBg}
      >
        <StatusBar style="light" />
        <View style={styles.loaderBottomCard}>
          <CricketLoaderAnimation />
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.titleText}>
              {queuedMode === 'RANKED' ? 'Searching Ranked Match...' : 'Searching Regular Match...'}
            </Text>
            <Text style={styles.subText}>
              Elapsed: {waitSec}s • T20I • 5 Cards (Bot joins at 10s)
            </Text>
          </View>
          <TouchableOpacity style={[styles.btnRed, { marginTop: 6 }]} onPress={cancelQueue}>
            <Text style={styles.btnText}>Cancel Queue</Text>
          </TouchableOpacity>
        </View>
        {renderErrorModal(errorMsg, () => setErrorMsg(null))}
      </ImageBackground>
    );
  }

  // BATTLE ARENA SCREEN
  if (match) {
    const isCompleted = match.state === 'MATCH_COMPLETED';
    const isYourTurn = match.activePlayerId === match.you.userId && !isCompleted;
    const roundRes = match.lastRoundResult;

    return (
      <SafeAreaView style={styles.stadiumBg}>
        <StatusBar style="dark" />
        <View style={styles.arenaHeader}>
          <View style={styles.hudChip}>
            <Text style={styles.boldDark}>
              {match.you.username}: {match.you.deckCount + match.you.wonCount} Cards
            </Text>
          </View>
          <View style={styles.hudChipGold}>
            <Text style={styles.boldDark}>
              Round {match.roundNumber} • Prize: {match.prizePileCount}
            </Text>
          </View>
          <View style={styles.hudChip}>
            <Text style={styles.boldDark}>
              {match.opponent.username}: {match.opponent.deckCount + match.opponent.wonCount} Cards
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 12, alignItems: 'center' }}>
          {roundRes && (
            <View style={styles.commentaryBanner}>
              <Text style={styles.boldDark}>
                {roundRes.winnerId === match.you.userId
                  ? `${getClashCommentary(roundRes.selectedStat, true)} (+${roundRes.cardsTransferred} Cards)`
                  : roundRes.outcome === 'TIE'
                  ? `Round Tied! Prize Pile: ${match.prizePileCount} Cards`
                  : getClashCommentary(roundRes.selectedStat, false)}
              </Text>
            </View>
          )}

          {isCompleted ? (
            <View style={styles.cardGold}>
              <Text style={styles.titleText}>
                {match.winnerId === match.you.userId
                  ? '🏆 MATCH VICTORY!'
                  : match.winnerId === null
                  ? '🤝 MATCH DRAW'
                  : 'MATCH DEFEAT'}
              </Text>
              <TouchableOpacity
                style={[styles.btnGold, { marginTop: 12 }]}
                onPress={() => {
                  setMatch(null);
                  void loadDashboard();
                }}
              >
                <Text style={styles.btnText}>Return to Lobby</Text>
              </TouchableOpacity>
            </View>
          ) : match.yourCurrentCard ? (
            <View style={styles.playerCardBox}>
              <View style={styles.rowBetween}>
                <Text style={styles.titleText}>{match.yourCurrentCard.playerName}</Text>
                <Text style={styles.brandBadge}>
                  OVR {match.yourCurrentCard.overallRating} • {match.yourCurrentCard.rarity}
                </Text>
              </View>
              <Text style={styles.subText}>
                {match.yourCurrentCard.countryCode} • {match.yourCurrentCard.format} •{' '}
                {isYourTurn ? 'YOUR TURN — Tap a Stat' : 'Opponent Choosing...'}
              </Text>

              <View style={styles.statsGrid}>
                {ARENA_STATS.map((st) => {
                  const val = match.yourCurrentCard?.stats?.[st.key];
                  return (
                    <TouchableOpacity
                      key={st.key}
                      disabled={!isYourTurn || moveBusy || val === null || val === undefined}
                      onPress={() => void playStat(st.key)}
                      style={[
                        styles.statBtn,
                        !isYourTurn || val === null || val === undefined ? { opacity: 0.55 } : null,
                      ]}
                    >
                      <Text style={styles.statLabel}>{st.label}</Text>
                      <Text style={styles.statVal}>{val ?? 'N/A'}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}
        </ScrollView>

        {/* Coin Toss Modal */}
        <Modal visible={!match.tossCompleted && !isCompleted} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.cardGold}>
              <Text style={styles.titleText}>🪙 Match Coin Toss</Text>
              <Text style={styles.subText}>Call Heads or Tails to decide who picks first!</Text>
              <View style={[styles.rowBetween, { marginTop: 14, gap: 10 }]}>
                <TouchableOpacity
                  style={[styles.btnGold, { flex: 1 }]}
                  disabled={tossBusy}
                  onPress={() => void submitToss('HEADS')}
                >
                  <Text style={styles.btnText}>HEADS</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btnGreen, { flex: 1 }]}
                  disabled={tossBusy}
                  onPress={() => void submitToss('TAILS')}
                >
                  <Text style={styles.btnText}>TAILS</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {renderErrorModal(errorMsg, () => setErrorMsg(null))}
      </SafeAreaView>
    );
  }

  // MAIN LOBBY HUD
  const league = getRankLeague(dash.rating);

  return (
    <SafeAreaView style={styles.stadiumBg}>
      <StatusBar style="dark" />
      <View style={styles.lobbyContainer}>
        {/* Top Row */}
        <View style={styles.rowBetween}>
          <View style={{ gap: 6 }}>
            <View style={styles.hudChipGold}>
              <Text style={styles.boldDark}>
                LVL {dash.level} • {dash.username}
              </Text>
            </View>
            <TouchableOpacity style={styles.hudChip} onPress={() => setLeaguesOpen(true)}>
              <Text style={styles.boldDark}>
                {league.icon} {league.name} • {dash.rating} Trophies
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <View style={styles.hudChipGold}>
              <Text style={styles.boldDark}>
                🪙 {dash.coins} Coins • 🏆 {dash.rating}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={styles.btnGoldSmall} onPress={openPacksModal}>
                <Text style={styles.boldDark}>Shop & Packs</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnGreenSmall} onPress={openCollectionModal}>
                <Text style={styles.boldDark}>Cards ({dash.collectionOwned})</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Center Pitch Visual */}
        <View style={styles.pitchStrip}>
          <Text style={styles.brandBadge}>WICKET ROYALE ARENA</Text>
          <Text style={styles.subText}>Wins: {dash.wins} • Matches: {dash.totalMatches}</Text>
        </View>

        {/* Bottom Row */}
        <View style={styles.rowBetween}>
          <TouchableOpacity style={styles.battleBtn} onPress={() => setBattleOpen(true)}>
            <Text style={styles.battleBtnTitle}>⚔️ BATTLE</Text>
            <Text style={styles.subText}>Regular, Ranked & Practice</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.hudChip} onPress={handleLogout}>
            <Text style={styles.boldDark}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Battle Selection Drawer */}
      <Modal visible={battleOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.titleText}>Select Battle Mode (5 Cards)</Text>
              <TouchableOpacity onPress={() => setBattleOpen(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={{ gap: 10, marginTop: 14 }}>
              <TouchableOpacity style={styles.btnGreen} onPress={() => void startMultiplayerQueue('QUICK_PLAY')}>
                <Text style={styles.btnText}>Regular Battle (Find Match)</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnGold} onPress={() => void startMultiplayerQueue('RANKED')}>
                <Text style={styles.btnText}>Ranked Battle ({league.name})</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnLight} onPress={() => void startPractice5()}>
                <Text style={styles.btnText}>Practice vs AI (5 Cards)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Ranked Leagues Roadmap */}
      <Modal visible={leaguesOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '85%' }]}>
            <View style={styles.rowBetween}>
              <Text style={styles.titleText}>Ranked Leagues Roadmap</Text>
              <TouchableOpacity onPress={() => setLeaguesOpen(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 10 }}>
              {RANK_LEAGUES.map((t) => {
                const isCurr = t.name === league.name;
                return (
                  <View
                    key={t.name}
                    style={[styles.leagueRow, isCurr ? { borderColor: '#B8860B', backgroundColor: '#FEF9E7' } : null]}
                  >
                    <Text style={styles.boldDark}>
                      {t.icon} {t.name} {isCurr ? '(Your Tier)' : ''}
                    </Text>
                    <Text style={styles.subText}>
                      {t.minRating} – {t.maxRating ?? '∞'} Trophies
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Collection Modal */}
      <Modal visible={collectionOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '85%' }]}>
            <View style={styles.rowBetween}>
              <Text style={styles.titleText}>Your Owned Cards ({collection.length})</Text>
              <TouchableOpacity onPress={() => setCollectionOpen(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 10 }}>
              {collection.map((c) => (
                <View key={c.id} style={styles.leagueRow}>
                  <Text style={styles.boldDark}>
                    {c.playerName} • OVR {c.overallRating}
                  </Text>
                  <Text style={styles.subText}>
                    {c.countryCode} • {c.format} • {c.rarity}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Shop & Packs Modal */}
      <Modal visible={packsOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '85%' }]}>
            <View style={styles.rowBetween}>
              <Text style={styles.titleText}>Card Packs (Coins: {dash.coins})</Text>
              <TouchableOpacity onPress={() => setPacksOpen(false)}>
                <Text style={styles.closeX}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 10 }}>
              {packs.map((p) => (
                <View key={p._id} style={[styles.leagueRow, styles.rowBetween]}>
                  <Text style={styles.boldDark}>{p.name}</Text>
                  <TouchableOpacity style={styles.btnGoldSmall} onPress={() => void buyPack(p._id)}>
                    <Text style={styles.boldDark}>Open ({p.priceCoins} 🪙)</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {renderErrorModal(errorMsg, () => setErrorMsg(null))}
    </SafeAreaView>
  );
}

function renderErrorModal(msg: string | null, onClose: () => void) {
  return (
    <Modal visible={Boolean(msg)} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.errorRect}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: '#991B1B', marginBottom: 6 }}>
            ! Notice
          </Text>
          <Text style={{ fontSize: 13, color: '#0F172A', textAlign: 'center', marginBottom: 14 }}>
            {msg}
          </Text>
          <TouchableOpacity style={styles.btnRed} onPress={onClose}>
            <Text style={styles.btnText}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  stadiumBg: { flex: 1, backgroundColor: '#22C55E' },
  loaderBg: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', padding: 18 },
  loaderBottomCard: { backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 8, borderWidth: 2, borderColor: '#B8860B', paddingHorizontal: 18, paddingVertical: 10, alignItems: 'center', gap: 6 },
  stadiumBgCenter: { flex: 1, backgroundColor: '#22C55E', justifyContent: 'center', alignItems: 'center', padding: 16 },
  lobbyContainer: { flex: 1, padding: 14, justifyContent: 'space-between' },
  authScroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  authCard: { width: 340, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 2, borderColor: '#B8860B', padding: 18, gap: 10 },
  cardGold: { backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 2, borderColor: '#B8860B', padding: 20, alignItems: 'center', minWidth: 280 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalCard: { width: '90%', maxWidth: 460, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 2, borderColor: '#B8860B', padding: 16 },
  errorRect: { width: 320, backgroundColor: '#FFFFFF', borderRadius: 2, borderWidth: 2, borderColor: '#991B1B', padding: 20, alignItems: 'center' },
  hudChip: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#CBD5E1', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7 },
  hudChipGold: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#B8860B', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7 },
  pitchStrip: { alignSelf: 'center', backgroundColor: '#FEF9E7', borderWidth: 2, borderColor: '#B8860B', borderRadius: 8, paddingHorizontal: 22, paddingVertical: 12, alignItems: 'center' },
  battleBtn: { backgroundColor: '#FCD34D', borderWidth: 2, borderColor: '#B8860B', borderRadius: 8, paddingHorizontal: 20, paddingVertical: 10 },
  battleBtnTitle: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  brandBadge: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#B8860B', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, fontSize: 11, fontWeight: '900', color: '#0F172A', alignSelf: 'center' },
  titleText: { fontSize: 17, fontWeight: '900', color: '#0F172A' },
  subText: { fontSize: 12, fontWeight: '600', color: '#334155', marginTop: 2 },
  boldDark: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  input: { borderWidth: 1, borderColor: '#94A3B8', borderRadius: 6, padding: 10, fontSize: 14, color: '#0F172A', backgroundColor: '#F8FAFC' },
  btnGold: { backgroundColor: '#FCD34D', borderWidth: 2, borderColor: '#B8860B', borderRadius: 6, padding: 11, alignItems: 'center' },
  btnGreen: { backgroundColor: '#BBF7D0', borderWidth: 2, borderColor: '#166534', borderRadius: 6, padding: 11, alignItems: 'center' },
  btnRed: { backgroundColor: '#FECACA', borderWidth: 2, borderColor: '#991B1B', borderRadius: 6, padding: 10, alignItems: 'center' },
  btnLight: { backgroundColor: '#E2E8F0', borderWidth: 2, borderColor: '#475569', borderRadius: 6, padding: 11, alignItems: 'center' },
  btnGoldSmall: { backgroundColor: '#FCD34D', borderWidth: 1.5, borderColor: '#B8860B', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  btnGreenSmall: { backgroundColor: '#BBF7D0', borderWidth: 1.5, borderColor: '#166534', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  btnText: { fontSize: 13, fontWeight: '900', color: '#0F172A' },
  linkText: { fontSize: 12, fontWeight: '800', color: '#166534' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeX: { fontSize: 18, fontWeight: '900', color: '#991B1B', paddingHorizontal: 6 },
  leagueRow: { padding: 10, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, marginBottom: 8, backgroundColor: '#F8FAFC' },
  arenaHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, gap: 8 },
  commentaryBanner: { backgroundColor: '#FEF9E7', borderWidth: 2, borderColor: '#B8860B', borderRadius: 6, padding: 10, marginBottom: 10, width: '100%', maxWidth: 520, alignItems: 'center' },
  playerCardBox: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#B8860B', borderRadius: 8, padding: 14, width: '100%', maxWidth: 520 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  statBtn: { minWidth: '30%', flexGrow: 1, backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: '#166534', borderRadius: 6, padding: 8, alignItems: 'center' },
  statLabel: { fontSize: 11, fontWeight: '700', color: '#334155' },
  statVal: { fontSize: 15, fontWeight: '900', color: '#0F172A', marginTop: 2 },
});
