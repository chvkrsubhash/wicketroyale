---
name: "Wicket Royale Design System"
description: "Tactical sports-card gaming design system combining Midnight Navy stadium depth, Royal Gold metallic accents, and crisp tabular typography for desktop-first multiplayer cricket trump card play."
---

## Overview

Wicket Royale is a competitive browser-based multiplayer cricket trump card game inspired by childhood physical trump cards. The interface embodies **Tactical Stadium Heritage**: crisp, information-rich, high-contrast desktop gaming with subtle metallic Royal Gold accents, Stadium Green pitch cues, and structured collectible card frames.

The design avoids generic SaaS bloat, heavy glassmorphism, neon glow blobs, and gambling/betting tropes. Instead, it treats every screen like a broadcast-grade cricket scorecard paired with tactile, collector-grade trading cards. Dark mode (Midnight Navy) is the primary arena polarity; light mode provides a clean daytime pavilion alternative.

## Colors

The palette anchors on Midnight Navy (`#0B1220`) and Surface Navy (`#151E2E`) for deep stadium focus, Royal Gold (`#D4AF37`) for championship prestige, and Stadium Green (`#14532D`) for pitch and victory cues. Semantic `light:` and `dark:` roles ensure WCAG AA contrast across both themes, while card rarity tokens (`rarity-common`, `rarity-rare`, `rarity-epic`, `rarity-legendary`, `rarity-mythic`) remain invariant across modes.

```yaml
colors:
  midnight-navy: "#0B1220"
  surface-navy: "#151E2E"
  royal-gold: "#D4AF37"
  stadium-green: "#14532D"
  success: "#22C55E"
  error-crimson: "#DC2626"
  primary-text: "#F8FAFC"
  secondary-text: "#94A3B8"
  border-slate: "#293548"
  rarity-common: "#94A3B8"
  rarity-rare: "#3B82F6"
  rarity-epic: "#A855F7"
  rarity-legendary: "#D4AF37"
  rarity-mythic: "#DC2626"
  light:
    primary: "#735C00"
    on-primary: "#FFFFFF"
    primary-container: "#D4AF37"
    on-primary-container: "#554300"
    secondary: "#2E6A41"
    on-secondary: "#FFFFFF"
    secondary-container: "#B1F2BE"
    on-secondary-container: "#347047"
    tertiary: "#415BA4"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#97B0FF"
    on-tertiary-container: "#254188"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F9F9FF"
    on-background: "#151B2A"
    surface: "#F9F9FF"
    surface-dim: "#D3DAEE"
    surface-bright: "#F9F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F3FF"
    surface-container: "#E9EDFF"
    surface-container-high: "#E2E8FC"
    surface-container-highest: "#DCE2F6"
    on-surface: "#151B2A"
    surface-variant: "#EDE1CA"
    on-surface-variant: "#4D4635"
    outline: "#7F7663"
    outline-variant: "#D0C5AF"
    inverse-surface: "#2A3040"
    inverse-on-surface: "#EDF0FF"
    inverse-primary: "#E9C349"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#F2CA50"
    on-primary: "#3C2F00"
    primary-container: "#D4AF37"
    on-primary-container: "#554300"
    secondary: "#96D5A3"
    on-secondary: "#00391A"
    secondary-container: "#15542E"
    on-secondary-container: "#88C796"
    tertiary: "#BFCDFF"
    on-tertiary: "#082B72"
    tertiary-container: "#97B0FF"
    on-tertiary-container: "#254188"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0B1220"
    on-background: "#F8FAFC"
    surface: "#0B1220"
    surface-dim: "#070E1C"
    surface-bright: "#323949"
    surface-container-lowest: "#070E1C"
    surface-container-low: "#151E2E"
    surface-container: "#19202E"
    surface-container-high: "#232A39"
    surface-container-highest: "#2E3544"
    on-surface: "#F8FAFC"
    surface-variant: "#293548"
    on-surface-variant: "#94A3B8"
    outline: "#64748B"
    outline-variant: "#293548"
    inverse-surface: "#DCE2F6"
    inverse-on-surface: "#2A3040"
    inverse-primary: "#735C00"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

A three-role broadcast typography hierarchy: **Red Hat Display** commands headlines, hero titles, and player names on cards; **Commissioner** handles dense stat tables, navigation, and body copy with crisp legibility; **Reddit Mono** renders card serial numbers, countdown timers, ratings, and tabular statistics (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 48px
    fontWeight: 800
    lineHeight: 54px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Red Hat Display"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "Reddit Mono"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Reddit Mono"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Reddit Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop-first responsive grid built on a 4px/8px base rhythm. Authenticated player and admin shells pair a fixed `240px` left sidebar (collapsing to `72px` on laptop, drawer on tablet, bottom bar on mobile) with a fluid main stage capped at `1440px`. The Battle Arena runs in full-width mode (`100vw`, no sidebar) engineered so an entire round fits within `1280x800` without vertical scrolling.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved through **tonal surface stepping** (`surface` -> `surface-container-low` -> `surface-container` -> `surface-container-high`) paired with crisp `1px` structural borders (`outline-variant` / `border-slate`). No backdrop-blur glassmorphism, no heavy drop shadows on standard UI panels. Only active collectible cards in the Battle Arena and modal dialogs receive subtle ambient elevation and metallic gold or rarity-colored rim borders.

## Shapes

Sharp, disciplined geometry inspired by physical trading cards and scoreboard modules. Buttons, inputs, and stat rows use `6px` (`DEFAULT`) or `4px` (`sm`) radii. Collectible cricket cards use `12px` (`md`) outer frames with `6px` inner stat cells. Avoid oversized pill/bubble cards.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, tactile, and restrained—never decorative. Interactive stat rows and buttons respond within `100ms` so battle selections feel instantaneous. Card deals, flips, and modal entrances decelerate cleanly over `220ms–260ms`. Honor `prefers-reduced-motion` and animate only `transform` and `opacity`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  card-flip:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Authoritative, competitive, sportsmanlike. Concise broadcast clarity—never casual slang, never betting/gambling terminology (use "Virtual Coins", "Prize Pile", "Match Entry", never "Bet", "Wager", or "Cash Out").
- **Capitalisation:** Title Case for navigation items, card headers, and primary CTAs; Sentence case for descriptions, form labels, and empty/error states.
- **Terminology:** Consistent domain terms: *Trump Stat*, *Prize Pile*, *Format* (Test, ODI, T20), *Role* (Batsman, Bowler, All-rounder, Wicketkeeper), *Rarity* (Common, Rare, Epic, Legendary, Mythic).
- **Button labels:** Action-verb phrases (*Confirm Stat*, *Create Private Room*, *Open Pack*, *Claim Reward*).
- **Numbers:** Format-specific cricket statistics (`tabular-nums`), `N/A` for unavailable stats, explicit `▲ Higher Wins` or `▼ Lower Wins` indicators on bowling economy/average/strike rate.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`

## Do's and Don'ts

- **Do** keep dark mode (`bg-dark-surface text-dark-on-surface`) as the default stadium experience with full `light:` / `dark:` token support.
- **Do** use `tabular-nums` on every cricket statistic, rating, timer, and leaderboard column.
- **Do** clearly mark `▼` (Lower Wins) on Bowling Average, Bowling Economy, and Bowling Strike Rate.
- **Don't** use glassmorphism (`backdrop-blur`), neon glow blobs, or gradient text headings.
- **Don't** expose hidden opponent card statistics before the reveal state in the Battle Arena.
- **Don't** include real-money, betting, or gambling language anywhere in the UI.
