# Wicket Royale

**Tagline:** *Your Cards. Your Strategy. Your Victory.*

Wicket Royale is a full-stack, server-authoritative multiplayer cricket trump card web application built with Next.js (App Router), Express.js, Socket.IO, MongoDB/Mongoose, and a pure TypeScript game engine, preserving the Google Stitch visual design system in `stitch-original/`.

---

## Architecture

- `apps/web` — Next.js App Router frontend (Tailwind CSS, TanStack Query, Zustand, Socket.IO Client)
- `apps/api` — Express.js + Socket.IO + Mongoose REST & real-time backend
- `packages/game-engine` — Standalone, server-authoritative trump card engine & rule-based AI (`Easy`, `Medium`, `Hard`, `Expert`)
- `packages/game-config` — Centralized stat definitions (`▲ Higher Wins` / `▼ Lower Wins`), Elo K-factors, rank tiers, and rating formulas
- `packages/shared-types` — Shared TypeScript DTOs
- `packages/validation` — Shared Zod schemas
- `stitch-original/` — Untouched Stitch visual export (source of truth)

---

## Quick Start

1. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```
   *(In development, leaving `MONGODB_URI` empty automatically starts an in-memory MongoDB instance with 105 seeded fictional cricket players and cards.)*

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run development servers (Web + API):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:4000`
   - Swagger Docs: `http://localhost:4000/api/docs`

4. **Provision an Administrator (optional):**
   ```bash
   ADMIN_EMAIL=admin@wicketroyale.local ADMIN_PASSWORD=StrongPassword123 npm run create-admin
   ```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start both Next.js frontend and Express/Socket.IO API |
| `npm run build` | Build all shared packages, API, and Next.js production bundle |
| `npm run typecheck` | Type-check all workspaces |
| `npm test` | Run all Vitest unit and integration tests |
| `npm run test:unit` | Run game engine & Elo unit tests |
| `npm run test:integration` | Run API & multiplayer integration tests |
| `npm run seed` | Seed 105 fictional players, cards, packs, and achievements |
| `npm run create-admin` | Provision an ADMIN or SUPER_ADMIN account from env vars |
| `npm run validate-env` | Validate environment variables |

