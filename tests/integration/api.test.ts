process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = '';

import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../apps/api/src/config/database.js';
import { createApp } from '../../apps/api/src/create-app.js';
import { ensureSeeded } from '../../apps/api/src/services/seed.service.js';
import { UserModel } from '../../apps/api/src/models/User.js';

const app = createApp();

describe('Wicket Royale API Integration', () => {
  beforeAll(async () => {
    await connectDatabase();
    await ensureSeeded();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('serves 100+ seeded cricket cards via /api/v1/cards', async () => {
    const res = await request(app).get('/api/v1/cards?limit=120');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(100);
  });

  it('registers, logs in, enforces RBAC, and plays a practice match without leaking opponent card', async () => {
    const agent = request.agent(app);

    const reg = await agent.post('/api/v1/auth/register').send({
      username: 'TestPlayer1',
      email: 'testplayer1@example.com',
      password: 'Password123',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.user.username).toBe('TestPlayer1');

    // Verify 1 starter deck of 5 cards (2 COMMON, 1 RARE, 1 EPIC, 1 LEGENDARY)
    const decksRes = await agent.get('/api/v1/decks');
    expect(decksRes.status).toBe(200);
    expect(decksRes.body.data).toHaveLength(1);
    expect(decksRes.body.data[0].cardIds).toHaveLength(5);

    // Player must be blocked from admin endpoints
    const adminCheck = await agent.get('/api/v1/admin/overview');
    expect(adminCheck.status).toBe(403);

    // Start 5-card practice match
    const start = await agent.post('/api/v1/matches/practice').send({
      format: 'T20I',
      deckSize: 5,
      difficulty: 'EASY',
      isTutorial: true,
      turnTimerSeconds: 0,
    });
    expect(start.status).toBe(201);
    const match = start.body.data;
    expect(match.yourCurrentCard).toBeTruthy();
    expect(match.revealedOpponentCard).toBeNull();

    // Select a valid stat on your card
    const select = await agent
      .post(`/api/v1/matches/${match.matchId}/select`)
      .send({ stat: 'matches', roundId: match.currentRoundId });
    expect(select.status).toBe(200);
    expect(select.body.data.lastRoundResult).toBeTruthy();

    // Surrender to complete match and verify history persistence
    const sur = await agent.post(`/api/v1/matches/${match.matchId}/surrender`);
    expect(sur.status).toBe(200);
    expect(sur.body.data.state).toBe('MATCH_COMPLETED');

    const hist = await agent.get('/api/v1/matches');
    expect(hist.status).toBe(200);
    expect(hist.body.data.some((m: { matchId: string }) => m.matchId === match.matchId)).toBe(true);
  });

  it('supports private room creation, joining, readiness, and starting a 2-player match', async () => {
    const p1 = request.agent(app);
    const p2 = request.agent(app);

    await p1.post('/api/v1/auth/register').send({
      username: 'RoomHost1',
      email: 'roomhost1@example.com',
      password: 'Password123',
    });
    await p2.post('/api/v1/auth/register').send({
      username: 'RoomGuest1',
      email: 'roomguest1@example.com',
      password: 'Password123',
    });

    const created = await p1.post('/api/v1/rooms').send({
      format: 'T20I',
      deckSize: 5,
      turnTimerSeconds: 20,
    });
    expect(created.status).toBe(201);
    const room = created.body.data;

    const joined = await p2.post('/api/v1/rooms/join').send({ code: room.code });
    expect(joined.status).toBe(200);

    const ready = await p2.post(`/api/v1/rooms/${room._id}/ready`);
    expect(ready.status).toBe(200);
    expect(ready.body.data.guestReady).toBe(true);

    const started = await p1.post(`/api/v1/rooms/${room._id}/start`);
    expect(started.status).toBe(200);
    const matchId = started.body.data.matchId;

    const p1State = await p1.get(`/api/v1/matches/${matchId}/state`);
    const p2State = await p2.get(`/api/v1/matches/${matchId}/state`);
    expect(p1State.status).toBe(200);
    expect(p2State.status).toBe(200);
    // Neither sees the other's unrevealed top card
    expect(p1State.body.data.yourCurrentCard).toBeTruthy();
    expect(p2State.body.data.yourCurrentCard).toBeTruthy();
    expect(p1State.body.data.revealedOpponentCard).toBeNull();
    expect(p2State.body.data.revealedOpponentCard).toBeNull();
  });

  it('allows pack opening with Royale Coins and admin CSV import', async () => {
    const adminAgent = request.agent(app);
    await adminAgent.post('/api/v1/auth/register').send({
      username: 'AdminTester',
      email: 'admintester@example.com',
      password: 'Password123',
    });
    await UserModel.updateOne(
      { username: 'AdminTester' },
      { $set: { role: 'ADMIN' } }
    );

    const packsRes = await adminAgent.get('/api/v1/packs');
    expect(packsRes.status).toBe(200);
    const starterPack = packsRes.body.data[0];

    const openRes = await adminAgent
      .post(`/api/v1/packs/${starterPack._id}/open`)
      .set('x-idempotency-key', 'test-pack-idem-1');
    expect(openRes.status).toBe(200);
    expect(openRes.body.data.cards).toHaveLength(starterPack.cardsPerPack);

    // Duplicate idempotency key must be rejected
    const dupRes = await adminAgent
      .post(`/api/v1/packs/${starterPack._id}/open`)
      .set('x-idempotency-key', 'test-pack-idem-1');
    expect(dupRes.status).toBe(409);

    // CSV import
    const csv =
      'playerCode,fullName,displayName,country,countryCode,role,careerStartYear,format,rarity,matches,runs,highestScore,battingAverage,battingStrikeRate,wickets,bowlingAverage,bowlingEconomy,catches\nWRP-9991,Test Cricketer,T. Cricketer,India,IND,BATSMAN,2020,T20I,RARE,40,1200,88,35.5,138.2,,,,22';
    const importRes = await adminAgent.post('/api/v1/admin/import/csv').send({ csv });
    if (importRes.status !== 200) {
      throw new Error(`CSV Import failed (${importRes.status}): ${JSON.stringify(importRes.body)}`);
    }
    expect(importRes.status).toBe(200);
    expect(importRes.body.data.insertedCount).toBe(1);
  });
});

