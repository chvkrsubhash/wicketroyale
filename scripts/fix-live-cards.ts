import { connectDatabase, disconnectDatabase } from '../apps/api/src/config/database.js';
import { CardModel, CricketPlayerModel } from '../apps/api/src/models/Cricket.js';
import { UserCollectionModel } from '../apps/api/src/models/Economy.js';
import { seedRealPlayersAndCards } from '../apps/api/src/services/seed.service.js';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Brings the cards already in the database up to date with real-players-verified.json.
 * Nothing is deleted and players keep every card they own. Safe to run more than once.
 */
async function main() {
  await connectDatabase();
  const synced = await seedRealPlayersAndCards();

  // Cards made from domestic T20 figures: retire the ones nobody owns.
  const file = path.resolve(process.cwd(), 'database/imports/real-players-verified.json');
  const records = JSON.parse(await fs.readFile(file, 'utf-8')) as {
    externalPlayerId: string;
    formats: Record<string, unknown>;
  }[];
  let retired = 0;
  const stillOwned: string[] = [];
  for (const record of records) {
    const player = await CricketPlayerModel.findOne({
      externalSource: 'wikipedia',
      externalPlayerId: record.externalPlayerId,
    }).lean();
    if (!player) continue;
    const extra = await CardModel.find({
      playerId: player._id,
      format: { $nin: Object.keys(record.formats) },
      archived: false,
    }).lean();
    for (const card of extra) {
      if (await UserCollectionModel.exists({ cardId: card._id })) {
        stillOwned.push(card.cardName);
      } else {
        await CardModel.updateOne({ _id: card._id }, { $set: { published: false, archived: true } });
        retired++;
      }
    }
  }

  console.log(`Updated ${synced.playersUpserted} players and ${synced.cardsUpserted} cards. Retired ${retired}.`);
  if (stillOwned.length) console.log(`Kept because players own them: ${stillOwned.join('; ')}`);
  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
