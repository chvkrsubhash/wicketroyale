# Wicket Royale — Testing Guide

## Test Suites

- **Unit Tests (`tests/unit/game-engine.test.ts`):**
  Tests card distribution, hidden-card sanitization, higher/lower stat comparisons, ties & prize pile accumulation, `N/A` missing statistic voiding, out-of-turn & stale-round rejection, surrender & disconnect forfeit, AI difficulty levels, Elo calculation, rank tiers, and pack probability sums.
- **Integration Tests (`tests/integration/api.test.ts`):**
  Tests `/api/v1/cards` (100+ seeded cards), registration/login/RBAC, full practice match lifecycle, private room creation/joining/readiness/start, pack opening idempotency, and admin CSV import.

## Running Tests

```bash
npm test
```

