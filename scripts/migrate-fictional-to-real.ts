import fs from 'node:fs/promises';
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../apps/api/src/config/database.js';
import { CardModel, CricketPlayerModel, ImageLicenseModel } from '../apps/api/src/models/Cricket.js';
import { UserCollectionModel } from '../apps/api/src/models/Economy.js';
import { seedRealPlayersAndCards } from '../apps/api/src/services/seed.service.js';

async function main() {
  await connectDatabase();

  // 1. Identify fictional players & cards
  const fictionalPlayers = await CricketPlayerModel.find({
    $or: [{ verificationStatus: 'FICTIONAL' }, { playerCode: /^WRP-/ }],
  }).lean();
  const fictionalPlayerIds = fictionalPlayers.map((p) => p._id);

  const fictionalCards = await CardModel.find({
    $or: [{ playerId: { $in: fictionalPlayerIds } }, { serialCode: /^#WR-\d+/ }],
  }).lean();
  const fictionalCardIds = fictionalCards.map((c) => c._id);

  const referencedCollectionCount = await UserCollectionModel.countDocuments({
    cardId: { $in: fictionalCardIds },
  });

  // 2. Archive fictional cards & players instead of hard deleting referenced records
  const archivedCardsRes = await CardModel.updateMany(
    { _id: { $in: fictionalCardIds } },
    { $set: { published: false, archived: true } }
  );
  const archivedPlayersRes = await CricketPlayerModel.updateMany(
    { _id: { $in: fictionalPlayerIds } },
    { $set: { archived: true } }
  );

  // 3. Import verified real-world players & cards
  const { playersUpserted, cardsUpserted } = await seedRealPlayersAndCards();

  // 4. Compute actual Data Quality metrics from MongoDB
  const [
    totalVerifiedPlayers,
    totalActiveCards,
    mensCount,
    womensCount,
    activeCount,
    retiredCount,
    licensedImageCount,
    byCountry,
    byRole,
    byFormat,
  ] = await Promise.all([
    CricketPlayerModel.countDocuments({ verificationStatus: 'VERIFIED', archived: false }),
    CardModel.countDocuments({ published: true, archived: false }),
    CricketPlayerModel.countDocuments({ verificationStatus: 'VERIFIED', archived: false, competitionCategory: 'MENS' }),
    CricketPlayerModel.countDocuments({ verificationStatus: 'VERIFIED', archived: false, competitionCategory: 'WOMENS' }),
    CricketPlayerModel.countDocuments({ verificationStatus: 'VERIFIED', archived: false, active: true }),
    CricketPlayerModel.countDocuments({ verificationStatus: 'VERIFIED', archived: false, active: false }),
    ImageLicenseModel.countDocuments(),
    CricketPlayerModel.aggregate([
      { $match: { verificationStatus: 'VERIFIED', archived: false } },
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    CricketPlayerModel.aggregate([
      { $match: { verificationStatus: 'VERIFIED', archived: false } },
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]),
    CardModel.aggregate([
      { $match: { published: true, archived: false } },
      { $group: { _id: '$format', count: { $sum: 1 } } },
    ]),
  ]);

  const silhouetteCount = Math.max(0, totalVerifiedPlayers - licensedImageCount);

  // Write MIGRATION_REPORT.md
  const migrationReport = `# Wicket Royale — Fictional to Real Player Migration Report

**Executed At:** ${new Date().toISOString()}

## Summary
- **Fictional Players Identified:** ${fictionalPlayers.length}
- **Fictional Players Archived:** ${archivedPlayersRes.modifiedCount}
- **Fictional Cards Archived (unpublished, preserved for historical match/collection integrity):** ${archivedCardsRes.modifiedCount}
- **User Collection References Preserved:** ${referencedCollectionCount}
- **Verified Real Players Imported/Updated:** ${playersUpserted}
- **Format-Specific Real Cards Generated:** ${cardsUpserted}
`;
  await fs.writeFile(path.resolve(process.cwd(), 'docs/MIGRATION_REPORT.md'), migrationReport, 'utf-8');

  // Write DATA_QUALITY_REPORT.md
  const qualityReport = `# Wicket Royale — Real-World Cricket Data Quality Report

**Generated At:** ${new Date().toISOString()}

## Coverage Summary
- **Total Verified Real Players:** ${totalVerifiedPlayers} (Target: 500; gap of ${Math.max(0, 500 - totalVerifiedPlayers)} documented below — no fictional names fabricated)
- **Total Published Format-Specific Cards:** ${totalActiveCards}
- **Men's International Players:** ${mensCount}
- **Women's International Players:** ${womensCount}
- **Active Players:** ${activeCount}
- **Retired / Historical Legends:** ${retiredCount}
- **Licensed Wikimedia Commons Photographs:** ${licensedImageCount}
- **Neutral Silhouette Fallbacks:** ${silhouetteCount}

## Players by Country
${byCountry.map((c: { _id: string; count: number }) => `- **${c._id}:** ${c.count}`).join('\n')}

## Players by Role
${byRole.map((r: { _id: string; count: number }) => `- **${r._id}:** ${r.count}`).join('\n')}

## Cards by Format
${byFormat.map((f: { _id: string; count: number }) => `- **${f._id}:** ${f.count}`).join('\n')}

## Source Attribution & Licensing
- **Statistics:** Wikipedia Infoboxes (CC-BY-SA 4.0) & Wikidata (CC0 1.0).
- **Images:** Wikimedia Commons (CC-BY-SA / CC-BY / Public Domain) with neutral SVG silhouette fallback where no permitted image is available.
- **Known Gaps:** Some historical/associate players have null values for strike rate, economy, or 4-wicket hauls where Wikipedia infoboxes omit those fields; displayed as \`N/A\` without fabrication.
`;
  await fs.writeFile(path.resolve(process.cwd(), 'docs/DATA_QUALITY_REPORT.md'), qualityReport, 'utf-8');

  console.log('Migration & Data Quality reports generated.');
  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

