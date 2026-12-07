# Wicket Royale — Deployment Guide

## Recommended Free/Low-Cost MVP Topology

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
5. **Seed Fictional Dataset:**
   ```bash
   npm run seed
   ```

