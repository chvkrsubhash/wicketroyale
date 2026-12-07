# Wicket Royale — Data Import & Update Guide

## Scripts
- **Fetch Real Players from Wikipedia & Wikidata:** `npx tsx scripts/fetch-real-players.ts` -> outputs `database/imports/real-players-verified.json`
- **Migrate Fictional to Real Players & Generate Reports:** `npx tsx scripts/migrate-fictional-to-real.ts`
- **Seed Database (Idempotent):** `npm run seed`

## Admin CSV Import
1. Sign in as `ADMIN` or `SUPER_ADMIN` and navigate to `/admin/import`.
2. Download the CSV template (`/api/v1/admin/import/template`).
3. Upload or paste CSV rows with `UPSERT` or `SKIP` duplicate handling.
4. Review the import summary and row-level validation errors.

