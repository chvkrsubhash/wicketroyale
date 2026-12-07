# Wicket Royale — Database Design, Security & Infrastructure Cost

## 1. MongoDB Collections

35+ normalized collections with appropriate indexes and TTLs:
- **Auth:** `users`, `sessions` (TTL), `verification_tokens` (TTL), `password_reset_tokens` (TTL)
- **Cricket & Cards:** `cricket_players`, `player_statistics`, `cards`, `card_versions`, `import_jobs`
- **Gameplay:** `matches`, `match_rounds`, `match_events`, `rooms` (TTL), `matchmaking_queue` (TTL)
- **Competitive & Economy:** `ratings`, `rating_history`, `wallets`, `wallet_transactions`, `card_packs`, `pack_openings`, `user_collections`, `decks`
- **Progression & Social:** `achievements`, `user_achievements`, `challenges`, `user_challenges`, `tournaments`, `tournament_participants`, `tournament_matches`, `friendships`, `friend_requests`, `blocked_users`, `notifications`, `reports`, `announcements`
- **Ops:** `game_configurations`, `audit_logs`

## 2. Security Controls

- **Password Hashing:** `bcryptjs` (cost 12) for all passwords; never logged or returned.
- **Session & Auth:** HTTP-only, `SameSite=Lax`, `Secure` (in prod) JWT access + refresh cookies with DB-backed session revocation.
- **RBAC:** `GUEST`, `PLAYER`, `ADMIN`, `SUPER_ADMIN` enforced on every Express route and Socket.IO handler.
- **Input & Injection:** Strict Zod validation on all REST bodies/queries and Socket.IO payloads; MongoDB query sanitization; CSV formula injection escaping (`=`, `+`, `-`, `@` prefixed on export).
- **Rate Limiting:** Strict rate limits on login, registration, password reset, room-code joining, and friend requests.
- **Anti-Cheat:** Authoritative server state, hidden-card stripping before broadcast, idempotency keys on rewards/packs/ratings, duplicate-round lock, and suspicious activity flagging for admin review.

## 3. Estimated Infrastructure Costs (MVP)

| Service | Tier | Monthly Cost |
|---------|------|-------------|
| Vercel (Next.js Frontend) | Hobby Free Tier | \$0 |
| Render / Railway / Fly.io (Node + Socket.IO API) | Free / Starter Tier | \$0 – \$5 |
| MongoDB Atlas | M0 Shared Cluster (512 MB) | \$0 |
| Cloudinary | Free Tier (25 credits/mo) | \$0 |
| Resend | Free Tier (3,000 emails/mo) | \$0 |
| **Total MVP** | | **\$0 – \$5 / month** |

