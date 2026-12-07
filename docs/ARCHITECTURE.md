# Wicket Royale — System Architecture

## Overview

Wicket Royale uses a **modular monolith** architecture inside an **npm workspaces** monorepo:

- **`apps/web` (Next.js App Router):** Renders the Stitch-faithful UI, manages client state via Zustand and server state via TanStack Query, and connects to the backend over REST (`/api/v1/*`) and Socket.IO.
- **`apps/api` (Node.js + Express + Socket.IO):** Single authoritative backend instance handling authentication, RBAC, REST endpoints, WebSocket real-time gameplay, matchmaking, and MongoDB persistence via Mongoose.
- **`packages/game-engine`:** Framework-agnostic, pure TypeScript trump card engine and rule-based AI engine. Zero dependency on Express, Mongoose, or React.
- **`packages/game-config`:** Centralized statistic definitions (higher/lower wins, formats, precision), rank tiers, Elo K-factors, rarities, and default game rules.
- **`packages/shared-types` & `packages/validation`:** Shared DTOs and Zod schemas ensuring end-to-end type safety and input validation.

## Why Modular Monolith?

1. **Free-tier / MVP friendly:** Runs on a single Node.js backend + Vercel frontend + MongoDB Atlas without paid Redis or Kubernetes.
2. **In-memory active match state + DB snapshots:** Active matches execute in controlled server memory with persistent MongoDB snapshots after each state transition for recovery.
3. **Clear scaling path:** Replacing the in-memory match store with Redis + `@socket.io/redis-adapter` later requires no changes to `packages/game-engine` or frontend contracts.

