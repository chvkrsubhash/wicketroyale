import http from 'node:http';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { ensureSeeded } from './services/seed.service.js';
import { setupSocketServer } from './socket.js';
import { createApp } from './create-app.js';

async function bootstrap() {
  await connectDatabase();
  await ensureSeeded();

  const app = createApp();
  const server = http.createServer(app);
  setupSocketServer(server);

  server.listen(env.PORT, () => {
    logger.info(`Wicket Royale API listening on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Failed to start API server');
  process.exit(1);
});

