process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = '';

import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MATCH_TIMING } from '@wicket-royale/game-config';
import type { EngineMatchState } from '@wicket-royale/game-engine';
import type { SanitizedMatchState, StatKey } from '@wicket-royale/shared-types';
import { connectDatabase, disconnectDatabase } from '../../apps/api/src/config/database.js';
import { createApp } from '../../apps/api/src/create-app.js';
import { MatchModel, MatchRoundModel } from '../../apps/api/src/models/Gameplay.js';
import { CardModel } from '../../apps/api/src/models/Cricket.js';
import { ensureSeeded } from '../../apps/api/src/services/seed.service.js';

const app = createApp();
type Agent = ReturnType<typeof request.agent>;

async function guest(): Promise<Agent> {
  const agent = request.agent(app);
  expect((await agent.post('/api/v1/auth/guest')).status).toBeLessThan(300);
  return agent;
}

async function practice(agent: Agent, extra: object = {}): Promise<SanitizedMatchState> {
  const res = await agent
    .post('/api/v1/matches/practice')
    .send({ format: 'ODI', deckSize: 5, difficulty: 'EASY', turnTimerSeconds: 20, ...extra });
  expect(res.status).toBe(201);
  return res.body.data;
}

const state = async (agent: Agent, id: string): Promise<SanitizedMatchState> =>
  (await agent.get(`/api/v1/matches/${id}/state`)).body.data;

async function edit(id: string, change: (m: EngineMatchState) => void) {
  const doc = await MatchModel.findOne({ matchId: id }).lean();
  const match = JSON.parse(doc!.snapshotJson!) as EngineMatchState;
  change(match);
  await MatchModel.updateOne({ matchId: id }, { $set: { snapshotJson: JSON.stringify(match) } });
}

/** Pretend `ms` passed while no server instance was awake to run a timer. */
const sleepServer = (id: string, ms: number) =>
  edit(id, (m) => {
    m.turnStartedAt -= ms;
    if (m.turnDeadlineAt) m.turnDeadlineAt -= ms;
    if (m.matchDeadlineAt) m.matchDeadlineAt -= ms;
  });

const giveTurnTo = (id: string, who: 'player1' | 'player2') =>
  edit(id, (m) => {
    m.activePlayerId = m[who].userId;
  });

const usable = (m: SanitizedMatchState): StatKey[] =>
  (Object.keys(m.yourCurrentCard!.stats) as StatKey[]).filter(
    (k) => ['runs', 'matches', 'highestScore', 'battingAverage'].includes(k) && m.yourCurrentCard!.stats[k] !== null
  );

describe('Match flow without relying on server timers', () => {
  beforeAll(async () => {
    await connectDatabase();
    if (!(await CardModel.countDocuments())) await ensureSeeded();
  });
  afterAll(disconnectDatabase);

  it('does not play round 1 while the toss result is showing', async () => {
    const agent = await guest();
    const { matchId } = await practice(agent);
    await agent.post(`/api/v1/matches/${matchId}/toss`).send({ call: 'HEADS' });
    await giveTurnTo(matchId, 'player2');
    await sleepServer(matchId, MATCH_TIMING.TOSS_RESULT_MS - 1000);
    expect((await state(agent, matchId)).roundNumber).toBe(1);

    const begun = (await agent.post(`/api/v1/matches/${matchId}/begin`)).body.data as SanitizedMatchState;
    expect(begun.turnStartedAt).toBeLessThanOrEqual(begun.serverNow);
    expect(begun.matchDeadlineAt - begun.turnStartedAt).toBe(begun.rules.maxDurationSeconds * 1000);
  });

  it('plays the bot turn on the next request, and reports what was really played', async () => {
    const agent = await guest();
    const { matchId } = await practice(agent);
    await agent.post(`/api/v1/matches/${matchId}/toss`).send({ call: 'HEADS' });
    await giveTurnTo(matchId, 'player2');
    await sleepServer(matchId, MATCH_TIMING.TOSS_RESULT_MS + MATCH_TIMING.BOT_THINK_MS + 100);
    const next = await state(agent, matchId);
    expect(next.roundNumber).toBe(2);
    const round = next.lastRoundResult!;
    expect(round.roundNumber).toBe(1);
    expect(round.player2Card.stats[round.selectedStat]).toBe(round.player2Value);
    expect(round.player1Card.stats[round.selectedStat]).toBe(round.player1Value);
    // The next turn waits until both cards have been shown.
    expect(next.turnStartedAt - Date.parse(round.timestamp)).toBe(MATCH_TIMING.ROUND_REVEAL_MS);
  });

  it('always reaches a result, even if the player leaves and comes back later', async () => {
    const agent = await guest();
    const { matchId } = await practice(agent, { difficulty: 'MEDIUM' });
    await agent.post(`/api/v1/matches/${matchId}/toss`).send({ call: 'TAILS' });
    await sleepServer(matchId, 60 * 60 * 1000);
    const end = await state(agent, matchId);
    expect(end.state).toBe('MATCH_COMPLETED');
    expect(end.endReason).not.toBeNull();
    expect((await state(agent, matchId)).stateVersion).toBe(end.stateVersion);
  });

  it('plays exactly the statistic the player chose', async () => {
    const agent = await guest();
    const { matchId } = await practice(agent);
    await agent.post(`/api/v1/matches/${matchId}/toss`).send({ call: 'HEADS' });
    await giveTurnTo(matchId, 'player1');
    await sleepServer(matchId, MATCH_TIMING.TOSS_RESULT_MS);
    const before = await state(agent, matchId);
    const stat = usable(before).at(-1)!;
    const res = await agent
      .post(`/api/v1/matches/${matchId}/select`)
      .send({ stat, roundId: before.currentRoundId });
    expect(res.status).toBe(200);
    expect(res.body.data.lastRoundResult.selectedStat).toBe(stat);
    expect(res.body.data.lastRoundResult.player1Card.id).toBe(before.yourCurrentCard!.id);
  });

  it('accepts a choice that arrives just after the timer, but not one long after', async () => {
    const agent = await guest();
    for (const [late, status] of [[500, 200], [5000, 400]] as const) {
      const { matchId } = await practice(agent);
      await agent.post(`/api/v1/matches/${matchId}/toss`).send({ call: 'HEADS' });
      await giveTurnTo(matchId, 'player1');
      const before = await state(agent, matchId);
      await sleepServer(matchId, MATCH_TIMING.TOSS_RESULT_MS + 20_000 + late);
      const res = await agent
        .post(`/api/v1/matches/${matchId}/select`)
        .send({ stat: usable(before)[0], roundId: before.currentRoundId });
      expect(res.status).toBe(status);
    }
  });

  it('counts a double click, or two server instances, as one move', async () => {
    const agent = await guest();
    const { matchId } = await practice(agent);
    await agent.post(`/api/v1/matches/${matchId}/toss`).send({ call: 'HEADS' });
    await giveTurnTo(matchId, 'player1');
    await sleepServer(matchId, MATCH_TIMING.TOSS_RESULT_MS);
    const before = await state(agent, matchId);
    const send = () =>
      agent
        .post(`/api/v1/matches/${matchId}/select`)
        .send({ stat: usable(before)[0], roundId: before.currentRoundId });
    const results = await Promise.all([send(), send(), send()]);
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await MatchRoundModel.countDocuments({ matchId })).toBe(1);
    expect((await state(agent, matchId)).roundNumber).toBe(2);
  });

  it('refuses people who are not in the match', async () => {
    const { matchId } = await practice(await guest());
    const stranger = await guest();
    expect((await stranger.get(`/api/v1/matches/${matchId}/state`)).status).toBe(403);
    expect((await stranger.post(`/api/v1/matches/${matchId}/surrender`)).status).toBe(403);
  });
});
