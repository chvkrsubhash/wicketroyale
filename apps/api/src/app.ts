import http from 'node:http';
import { createApp } from './create-app.js';
import { connectDatabase } from './config/database.js';
import { logger } from './config/logger.js';
import { setupSocketServer } from './socket.js';

let connecting: Promise<void> | undefined;
function ready() {
  connecting ??= connectDatabase().finally(() => { connecting = undefined; });
  return connecting;
}

const app = createApp();
const server = http.createServer((req, res) => {
  ready().then(() => app(req, res)).catch((err) => {
    logger.error({ err }, 'API database unavailable');
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: { message: 'Database unavailable' } }));
  });
});

const io = setupSocketServer(server);
io.use((_socket, next) => {
  ready().then(() => next(), next);
});

export = server;
