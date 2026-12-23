# Match and card fixes

## Put it live
1. Push this branch and test the preview link that Vercel makes.
2. Merge it. Vercel then updates the live game.
3. In MongoDB Atlas, make a backup (or export) of the database.
4. On your computer, with `MONGODB_URI` and `MONGODB_DATABASE` set in your local `.env`, run:

   npm install
   npm run build:packages
   npm run fix-cards

`fix-cards` corrects the cards already in the live database. It deletes nothing, players keep every
card they own, and it is safe to run again. Never put the `.env` file in GitHub.

## Where things are
- `apps/api/src/services/match.service.ts`: the match is saved in MongoDB after every move, so any server can continue it.
- `apps/web/src/lib/useMatch.ts`: keeps the battle screen in step with the server.
- `database/imports/player-corrections.json`: every hand-made card correction. Edit this file to fix another card,
  then run `npx tsx scripts/player-corrections.ts` and `npm run fix-cards`.
