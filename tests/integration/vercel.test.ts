import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { io } from 'socket.io-client';
import { afterAll, it, expect } from 'vitest';
import server from '../../apps/api/src/vercel.mjs';
import { disconnectDatabase } from '../../apps/api/src/config/database.js';

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await disconnectDatabase();
});

it('serves HTTP requests and authenticated WebSockets from the same entry point', async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const [health, guest] = await Promise.all([
    request(origin).get('/health'),
    request(origin).post('/api/v1/auth/guest'),
  ]);
  expect(health.body.status).toBe('ok');
  expect(guest.body.data.accessToken).toBeTruthy();
  const socket = io(origin, {
    autoConnect: false,
    reconnection: false,
    transports: ['websocket'],
    auth: { token: guest.body.data.accessToken },
  });
  try {
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
      socket.connect();
    });
    expect(socket.connected).toBe(true);
  } finally {
    socket.disconnect();
  }
});
