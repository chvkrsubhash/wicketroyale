import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let memoryServer: { stop: () => Promise<boolean>; getUri: () => string } | null = null;

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  let uri = env.NODE_ENV === 'test' ? process.env.TEST_MONGODB_URI ?? '' : env.MONGODB_URI;
  if (!uri) {
    if (env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI is required in production');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const created = await MongoMemoryServer.create({
      instance: { dbName: env.MONGODB_DATABASE },
    });
    memoryServer = created;
    uri = created.getUri();
    logger.warn(
      { db: env.MONGODB_DATABASE },
      'MONGODB_URI not set — running with local in-memory MongoDB (development/test substitute)'
    );
  }

  try {
    if (uri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
    await mongoose.connect(uri, {
      dbName: env.MONGODB_DATABASE,
    });
  } catch (err) {
    if (env.NODE_ENV === 'production') {
      throw err;
    }
    logger.warn(
      { err: (err as Error).message },
      'Remote MongoDB unreachable — falling back to local in-memory MongoDB for development'
    );
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const created = await MongoMemoryServer.create({
      instance: { dbName: env.MONGODB_DATABASE },
    });
    memoryServer = created;
    await mongoose.connect(created.getUri(), {
      dbName: env.MONGODB_DATABASE,
    });
  }
  logger.info({ db: env.MONGODB_DATABASE }, 'Connected to MongoDB');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

