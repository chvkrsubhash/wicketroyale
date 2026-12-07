# Wicket Royale — REST API & WebSocket Reference

**Base URL:** `/api/v1`  
**Interactive OpenAPI UI:** `/api/docs`

## Response Format

Success:
```json
{ "success": true, "data": {}, "message": "Operation completed", "meta": {} }
```

Error:
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Invalid request", "details": [] } }
```

## REST Endpoints

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/guest`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/verify-email`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/change-password`, `GET /auth/me`, `DELETE /auth/account`
- **Players & Cards:** `GET /players`, `GET /players/:id`, `GET /cards`, `GET /cards/:id`
- **Matches:** `POST /matches/practice`, `GET /matches`, `GET /matches/:id`, `GET /matches/:id/rounds`, `GET /matches/:id/state`, `POST /matches/:id/select`, `POST /matches/:id/surrender`
- **Rooms:** `POST /rooms`, `GET /rooms`, `POST /rooms/join`, `GET /rooms/:id`, `POST /rooms/:id/ready`, `POST /rooms/:id/start`
- **Progression & Social:** `GET /users/me/dashboard`, `GET /leaderboard`, `GET /ratings/me/history`, `GET /collection`, `POST|DELETE /collection/:cardId/favourite`, `GET|POST /decks`, `DELETE /decks/:id`, `GET /wallet`, `POST /rewards/daily-claim`, `GET /packs`, `POST /packs/:id/open`, `GET /achievements`, `GET /notifications`, `POST /notifications/read-all`, `GET /friends`, `POST /friends/request`, `POST /friends/accept`, `POST /users/:id/report`, `GET /tournaments`, `POST /tournaments/:id/register`
- **Admin (`ADMIN` / `SUPER_ADMIN`):** `GET /admin/overview`, `GET /admin/users`, `PATCH /admin/users/:id/status`, `POST /admin/players`, `PATCH /admin/players/:id`, `POST /admin/cards`, `PATCH /admin/cards/:id`, `GET /admin/import/template`, `GET /admin/players/export`, `POST /admin/import/csv`, `GET /admin/audit-logs`, `GET /admin/reports`, `POST /admin/announcements`, `GET|PUT /admin/config`

## Socket.IO Events

- **Client → Server:** `matchmaking:join`, `matchmaking:cancel`, `room:join-channel`, `room:notify-start`, `match:join`, `match:select-attribute`, `match:surrender`
- **Server → Client:** `matchmaking:queued`, `matchmaking:found`, `matchmaking:cancelled`, `room:updated`, `match:started`, `match:state`, `match:round-result`, `match:opponent-disconnected`, `match:opponent-reconnected`, `match:error`

