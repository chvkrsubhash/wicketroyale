import { connectDatabase, disconnectDatabase } from '../apps/api/src/config/database.js';
import { ensureSeeded } from '../apps/api/src/services/seed.service.js';

async function main() {
  await connectDatabase();
  await ensureSeeded();
  console.log('Database seeded with verified cricket players, cards, packs, and achievements.');
  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

