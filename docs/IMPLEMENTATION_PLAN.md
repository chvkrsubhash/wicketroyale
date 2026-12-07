# Wicket Royale — Implementation Plan & Milestones

## 1. Monorepo Architecture

```
wicket-royale/
├── stitch-original/          # Untouched Stitch export (visual source of truth)
├── apps/
│   ├── web/                  # Next.js (App Router, TypeScript, Tailwind CSS)
│   └── api/                  # Express.js + Socket.IO + Mongoose + Zod
├── packages/
│   ├── shared-types/         # Shared TypeScript interfaces & DTOs
│   ├── validation/           # Shared Zod schemas
│   ├── game-config/          # Stat definitions, ranks, rarities, default rules
│   └── game-engine/          # Pure, server-authoritative trump card engine + AI
├── database/
│   └── seeds/                # 100+ fictional cricket players + cards + packs + achievements
├── scripts/                  # Admin provisioning, env validation, seed scripts
├── docs/                     # Architecture, rules, API, security, testing docs
├── tests/                    # Unit, integration, and E2E test suites
├── .env.example
├── package.json              # npm workspaces
└── README.md
```

## 2. Dependency Requirements

- **Root / Tooling:** TypeScript 5.x, Vitest, ESLint, concurrently, tsx
- **Frontend (`apps/web`):** `next`, `react`, `react-dom`, `tailwindcss`, `framer-motion`, `@tanstack/react-query`, `zustand`, `react-hook-form`, `@hookform/resolvers`, `zod`, `socket.io-client`
- **Backend (`apps/api`):** `express`, `socket.io`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `helmet`, `compression`, `express-rate-limit`, `zod`, `pino`, `csv-parse`, `multer`, `resend`, `cloudinary`, `dotenv`, `swagger-ui-express`
- **Testing:** `vitest`, `supertest`, `mongodb-memory-server`, `@playwright/test`

## 3. Development Milestones

- **Phase 0:** Frontend Audit, Screen Inventory, Architecture, DB, Engine & Security Design (Done)
- **Phase 1:** Monorepo Foundation, `packages/*`, Next.js + Express + MongoDB connection, Stitch layouts integrated
- **Phase 2:** Authentication (HTTP-only JWT cookies, Guest sessions, RBAC), Admin CRUD for Players/Cards, CSV Import, 100+ Fictional Seed Dataset
- **Phase 3:** Pure `packages/game-engine` (Distribution, Comparison, Ties, Prize Pile, State Machine, Invariants) + Unit Tests
- **Phase 4:** Computer Opponent Engine (Easy/Medium/Hard/Expert + Tutorial) + Practice Arena + Battle Arena Integration
- **Phase 5:** Real-Time Multiplayer via Socket.IO (Private Rooms, Matchmaking Queue, Timers, Reconnection, Per-player Sanitized State)
- **Phase 6:** Competitive System (Elo Ratings, Rank Tiers, Leaderboards, Match History & Round Replay, Anti-Cheat Controls)
- **Phase 7:** Progression System (Card Collections, Royale Coins Wallet Ledger, Virtual Card Packs, Custom Decks, Achievements & Daily/Weekly Challenges)
- **Phase 8:** Extended Features (Single-Elimination Tournaments, Friends/Blocks/Reports, Notifications, Full Admin Modules)
- **Phase 9:** QA, Security & Accessibility Verification, Unit/Integration Tests, Documentation
- **Phase 10:** Production Build Verification & Deployment Guides

