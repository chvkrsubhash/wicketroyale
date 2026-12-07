# Wicket Royale — Card Rating & Rarity Formula

Overall game ratings (`55–99`) and rarity tiers (`COMMON`, `RARE`, `EPIC`, `LEGENDARY`, `MYTHIC`) are **Wicket Royale game-generated metadata**, not official ICC rankings. Actual career statistics are never modified by rarity.

## Formula (`packages/game-config/src/index.ts`)
1. **Sample-Size Dampening (`sampleFactor`):** `0.72 + 0.28 * min(matches, threshold) / threshold` (Test: 25, ODI: 30, T20I: 20) prevents players with 1–2 matches from receiving inflated ratings.
2. **Role Weighting:**
   - **Batsman / Wicketkeeper:** Batting Average, Batting Strike Rate, Total Runs, Catches.
   - **Bowler:** Wickets, Bowling Economy, Catches.
   - **All-Rounder:** Balanced combination of Batting Average, Strike Rate, Wickets, Economy, and Catches.
3. **Rarity Mapping:** `MYTHIC` (OVR >= 92), `LEGENDARY` (OVR >= 86 or Retired Legend >= 83), `EPIC` (OVR >= 78), `RARE` (OVR >= 70), `COMMON` (< 70).

