# Wicket Royale — Deployment Guide

## Deploy the website and API in one Vercel project

1. Create a MongoDB Atlas database user with read/write access to `wicket_royale`. Configure Atlas network access for the API and the machine that will seed the database.
2. Import `chvkrsubhash/wicketroyale` from GitHub in Vercel. Choose branch `main` and leave the project root at `./`. The root `vercel.json` defines both services and their routes.
3. Set the following production environment variables in Vercel before deploying.

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Atlas connection string with the database user's credentials |
| `MONGODB_DATABASE` | `wicket_royale` |
| `FRONTEND_URL` | Your production HTTPS origin without a trailing slash |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `SESSION_SECRET` | A separate random secret for each variable |

Generate three values locally with `node -e "for(let i=0;i<3;i++) console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. The production website uses the current origin for both API requests and WebSockets by default.

4. Seed a new database once from the repository root. Set `MONGODB_URI` and `MONGODB_DATABASE` in your local environment to the same Atlas values, then run `npm ci`, `npm run build:packages`, and `npm run seed`. Seeding runs separately from Vercel requests so a cold start only connects to MongoDB.
5. Click **Deploy**. Confirm `FRONTEND_URL` matches the production domain Vercel assigned. Redeploy after changing environment variables.
6. Open `/health`, then `/api/v1/cards?limit=1` on that domain. Check for a healthy JSON response and a seeded card. Sign in, refresh the dashboard, and play a practice match.

Matchmaking, live room broadcasts, and game timers currently use process memory. Players routed to different Vercel instances can miss matches or updates. Reliable multiplayer across instances requires shared matchmaking, event delivery, and timer coordination.

## Separate frontend and backend hosting

1. **Frontend (`apps/web`) → Vercel:**
   - Root directory: `apps/web` (or monorepo build `npm run build -w @wicket-royale/web`)
   - Set `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1` and `NEXT_PUBLIC_SOCKET_URL=https://api.yourdomain.com`.
2. **Backend (`apps/api`) → Render / Railway / Fly.io (WebSocket-compatible):**
   - Build command: `npm run build:packages && npm run build -w @wicket-royale/api`
   - Start command: `npm run start -w @wicket-royale/api`
   - Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `SESSION_SECRET`, `FRONTEND_URL`.
3. **Database → MongoDB Atlas (M0 Free Tier):**
   - Create cluster, allow backend IP / `0.0.0.0/0` (with strong DB user), set `MONGODB_URI`.
4. **Provision Initial Admin:**
   ```bash
   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=StrongPassword123 npm run create-admin
   ```
5. **Seed the verified cricket dataset:**
   ```bash
   npm run seed
   ```

