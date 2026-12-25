# 🏏 Wicket Royale

> **Your Cards. Your Strategy. Your Victory.**

Wicket Royale is a full-stack, multiplayer cricket trump card game for the web. The server is authoritative: game rules are enforced by a standalone TypeScript engine rather than the browser.

## Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
- [Design System](#design-system)

## Features

- **Real-time multiplayer** powered by Socket.IO
- **AI opponents** with four rule-based difficulty levels: Easy, Medium, Hard and Expert
- **Competitive progression** with Elo ratings and rank tiers
- **Collectibles** including player cards, packs and achievements
- **Fictional roster** of 105 seeded cricket players
- **Interactive API docs** through Swagger

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js (App Router), Tailwind CSS, TanStack Query, Zustand |
| Backend | Express.js, REST |
| Real time | Socket.IO |
| Database | MongoDB, Mongoose |
| Language and validation | TypeScript, Zod |
| Testing | Vitest |

## Architecture

```mermaid
flowchart LR
    Web["apps/web<br/>Next.js"] <-->|REST + Socket.IO| API["apps/api<br/>Express"]
    API --> Engine["packages/game-engine<br/>Rules + AI"]
    API --> DB[("MongoDB")]
```

### Project structure

```text
.
├── apps/
│   ├── web/              # Next.js frontend
│   └── api/              # REST and real-time backend
├── packages/
│   ├── game-engine/      # Server-authoritative trump card engine and AI
│   ├── game-config/      # Stat definitions, Elo K-factors, rank tiers, rating formulas
│   ├── shared-types/     # Shared TypeScript DTOs
│   └── validation/       # Shared Zod schemas
└── stitch-original/      # Original Stitch design export (do not edit)
```

Each stat in `game-config` is marked as either **▲ Higher Wins** or **▼ Lower Wins**.

## Getting Started

### Prerequisites

- Node.js and npm
- A MongoDB instance (optional in development)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure the environment

```bash
cp .env.example .env
```

> [!TIP]
> In development, leave `MONGODB_URI` empty to start an in-memory MongoDB instance, seeded with 105 fictional players and their cards. No database setup is needed.

### 3. Start the development servers

```bash
npm run dev
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:4000 |
| Swagger docs | http://localhost:4000/api/docs |

### 4. Create an administrator (optional)

```bash
ADMIN_EMAIL=admin@wicketroyale.local \
ADMIN_PASSWORD='<choose-a-strong-password>' \
npm run create-admin
```

> [!WARNING]
> Use your own unique password, and never commit real credentials to the repository.

## Scripts

### Development and build

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the web app and API together |
| `npm run build` | Build shared packages, API and the Next.js production bundle |
| `npm run typecheck` | Type-check all workspaces |

### Testing

| Command | Description |
|---------|-------------|
| `npm test` | Run all unit and integration tests |
| `npm run test:unit` | Run game engine and Elo unit tests |
| `npm run test:integration` | Run API and multiplayer integration tests |

### Data and administration

| Command | Description |
|---------|-------------|
| `npm run seed` | Seed players, cards, packs and achievements |
| `npm run create-admin` | Create an `ADMIN` or `SUPER_ADMIN` account from environment variables |
| `npm run validate-env` | Validate environment variables |

## Design System

The UI preserves the Google Stitch visual design system. The export in `stitch-original/` is the source of truth and should remain untouched.
