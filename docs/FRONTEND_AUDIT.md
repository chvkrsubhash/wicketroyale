# Wicket Royale — Frontend Integration Audit

**Date:** 2026-12-07  
**Source of Truth:** `stitch-original/` (preserved untouched)

---

## 1. Existing Stitch Export Inventory

All original exported files are preserved verbatim in `stitch-original/`:

| File | Lines | Purpose |
|------|-------|---------|
| `wicket_royale_design_system.md` | 296 | Canonical color tokens, typography, spacing, elevation, motion, and voice guidelines |
| `wicket_royale_landing_page/code.html` | 534 | Public landing page with hero, 3-card showcase, game modes, how-to-play, leaderboard preview, FAQ, footer |
| `player_dashboard_dashboard/code.html` | 577 | Authenticated player shell (`AppShell`), welcome & active match banner, 4 KPIs, recent match history, featured cards, daily challenges, online friends, upcoming tournament, mobile bottom nav |
| `battle_arena_battle_matchid/code.html` | 531 | Full-width `1280x800` zero-scroll Battle Arena with player identity strip, selectable stat rows, central VS/timer/prize pile, hidden/revealed opponent card, activity log slide-over, surrender modal |
| `card_collection_collection/code.html` | 402 | Card Collection inside `AppShell` with completion progress bar, search/format/role/rarity filters, 4-column card grid (Legendary, Mythic, Epic, Locked states) |
| `admin_dashboard_admin/code.html` | 324 | Administrator Overview inside `AdminShell` with 4 KPIs, 7-day match activity bar chart, recent administrative actions table |

---

## 2. Design System Tokens (Visual Source of Truth)

- **Colors:** Midnight Navy (`#0B1220`), Surface Navy (`#151E2E`), Royal Gold (`#D4AF37`), Stadium Green (`#14532D`), Success (`#22C55E`), Error Crimson (`#DC2626`), Border Slate (`#293548`). Full `light-*` and `dark-*` Material-style surface tokens.
- **Rarity Tokens:** Common (`#94A3B8`), Rare (`#3B82F6`), Epic (`#A855F7`), Legendary (`#D4AF37`), Mythic (`#DC2626`).
- **Typography:** `Red Hat Display` (display/headline), `Commissioner` (body/label), `Reddit Mono` (mono/tabular-nums for stats, ratings, timers, serials), `Material Symbols Outlined` (icons).
- **Theme:** `darkMode: 'class'` with `<html class="dark">` default and light/dark toggle.
- **Anti-patterns avoided:** No `backdrop-blur` glassmorphism, no neon glow blobs, no betting/gambling terms.

---

## 3. Reusable UI Components Identified

1. **AppShell (`player_dashboard_dashboard` & `card_collection_collection`)**: Fixed `240px` (`lg:w-60`) left sidebar with 13 nav links + Season Tier card, `64px` top bar (breadcrumb, search, level & Royale Coins pill, theme toggle, notifications badge, user avatar), and 5-item mobile bottom navigation bar.
2. **AdminShell (`admin_dashboard_admin`)**: Fixed `256px` (`lg:w-64`) left sidebar with `WR ADMIN` + `OPS` badge, 11 admin nav links (with report count badge), WebSocket health footer, and admin top bar.
3. **CricketCard**: Reusable card frame (`Common`, `Rare`, `Epic`, `Legendary`, `Mythic`, `Locked`) with `#WR-XXX • Format`, rarity badge, portrait, OVR rating badge, country/role/era, and format-specific stat rows with `▲` / `▼` indicators.
4. **StatTable**: Standard data table with `tabular-nums` alignment (Leaderboard, Recent Match History, Admin Actions).
5. **Modal / Slide-over**: Surrender confirmation dialog (`role="dialog"`), Match Activity Log slide-over.

---

## 4. Navigation Flows & Screen Inventory

| Route | Screen | Status in Stitch | Target Implementation |
|-------|--------|------------------|-----------------------|
| `/` | Landing Page | Exported | Next.js `app/page.tsx` (live leaderboard preview + auth/guest CTAs) |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Authentication | Missing | Built using Stitch surface/input/button tokens |
| `/dashboard` | Player Dashboard | Exported | `app/(player)/dashboard/page.tsx` |
| `/play` | Play / Practice / Tutorial / Quick Play / Ranked / Legends | Missing (linked in sidebar) | `app/(player)/play/page.tsx` |
| `/multiplayer` | Live Matchmaking Queue | Missing (linked in sidebar) | `app/(player)/multiplayer/page.tsx` |
| `/rooms`, `/rooms/[code]` | Private Rooms Lobby | Missing (linked in sidebar) | `app/(player)/rooms/page.tsx` |
| `/battle/[matchId]` | Battle Arena | Exported | `app/battle/[matchId]/page.tsx` |
| `/collection` | Card Collection | Exported | `app/(player)/collection/page.tsx` |
| `/deck-builder` | Custom Deck Builder | Missing (linked in sidebar) | `app/(player)/deck-builder/page.tsx` |
| `/packs` | Virtual Card Packs Store & Opener | Missing (linked in sidebar) | `app/(player)/packs/page.tsx` |
| `/tournaments`, `/tournaments/[id]` | Tournaments & Brackets | Missing (linked in sidebar) | `app/(player)/tournaments/page.tsx` |
| `/leaderboard` | Global Royal Ladder | Missing (linked in sidebar) | `app/(player)/leaderboard/page.tsx` |
| `/history`, `/history/[matchId]` | Match History & Round Replay | Missing (linked in sidebar) | `app/(player)/history/page.tsx` |
| `/friends` | Friends, Requests, Invites, Search | Missing (linked in sidebar) | `app/(player)/friends/page.tsx` |
| `/achievements` | Achievements & Daily/Weekly Challenges | Missing (linked in sidebar) | `app/(player)/achievements/page.tsx` |
| `/settings` | Profile, Password, Sessions, Preferences | Missing (linked in sidebar) | `app/(player)/settings/page.tsx` |
| `/admin` | Admin Overview | Exported | `app/admin/page.tsx` |
| `/admin/users`, `/admin/players`, `/admin/cards`, `/admin/import`, `/admin/packs`, `/admin/matches`, `/admin/tournaments`, `/admin/reports`, `/admin/rules`, `/admin/audit` | Admin Modules | Missing (linked in sidebar) | `app/admin/*/page.tsx` |

---

## 5. Missing Functionality, Duplicates & Responsiveness Notes

1. **Duplicate Components:** `AppShell` sidebar and top header are duplicated across `player_dashboard_dashboard/code.html` and `card_collection_collection/code.html`. These will be extracted into a single `apps/web/src/components/layout/AppShell.tsx`.
2. **Responsiveness Issues:**
   - The Stitch HTML uses `min-h-[1024px]` (annotated `data-stitch-vh="min-h-[1024px]===min-h-screen"`), which should be converted to `min-h-screen` in React.
   - `AppShell` and `AdminShell` sidebars are `hidden lg:flex`; tablet/mobile users need a responsive drawer toggle in addition to the mobile bottom nav so all 13 player links and 11 admin links are reachable on smaller viewports.
   - `battle_arena_battle_matchid` stacks 3 columns vertically on `< lg` screens; mobile layout needs compact card headers so stat rows remain usable without excessive scrolling.
3. **External Image URLs:** Stitch HTML references `lh3.googleusercontent.com/aida/...` URLs. We will preserve them as primary or fallback to local SVG/PNG portraits in `/images/` if external images fail to load.
4. **Static Mock Data:** All KPIs, leaderboards, match logs, and card grids in Stitch HTML are static and will be replaced with real TanStack Query + Socket.IO data.

