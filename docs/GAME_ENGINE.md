# Wicket Royale — Game Rules & Engine Design

## Core Trump Card Rules

1. **Deck Distribution:** Equal numbers of cards (`5`, `10`, `15`, or `20`) are dealt from a securely shuffled (`crypto.randomInt` Fisher-Yates) eligible card pool.
2. **Turn & Selection:** Only the active player may select a statistic on their current top card. Opponent cards remain completely hidden until reveal.
3. **Comparison Directions:**
   - **Higher Wins (`▲`):** Matches, Runs, Highest Score, Batting Average, Batting Strike Rate, Centuries, Half-Centuries, Fours, Sixes, Wickets, Catches, Stumpings.
   - **Lower Wins (`▼`):** Bowling Average, Bowling Economy, Bowling Strike Rate.
4. **Missing Statistics (`N/A`):**
   - `N/A` is stored as `null`, never `0`.
   - Active player cannot select a statistic that is `null` on their own card.
   - If the opponent's card has `null` for the selected statistic, the comparison is **voided** (neither player wins; both cards return to the bottom of their respective decks, and turn alternates to prevent infinite loops).
5. **Ties & Prize Pile:**
   - Equal values move both cards into the **Shared Prize Pile**.
   - The active player retains their turn (configurable), and the next round winner claims all cards in the Prize Pile plus both round cards.
   - If a player runs out of cards during a tie chain, remaining prize pile cards are handled by the configured tie-exhaustion rule (draw or card-count).
6. **Match Completion:**
   - A player collects all cards, OR opponent surrenders, OR opponent exceeds disconnect grace period, OR max rounds / max duration is reached (winner decided by total card count; equal counts = Draw).

## Match State Machine

`CREATED` → `WAITING_FOR_PLAYERS` → `INITIALIZING` → `DEALING_CARDS` → `WAITING_FOR_SELECTION` → `ATTRIBUTE_LOCKED` → `REVEALING_CARDS` → `RESOLVING_ROUND` → `ROUND_COMPLETED` → (`WAITING_FOR_SELECTION` | `MATCH_COMPLETED` | `MATCH_CANCELLED`).

Side states: `PAUSED`, `RECONNECTING`.

Every transition validates the current state, increments `stateVersion`, generates a unique `roundId`, and rejects duplicate or out-of-turn actions.

## Game Engine Invariants

1. Total cards across `player1.deck + player2.deck + prizePile` is strictly constant throughout the match.
2. No card ID is ever duplicated or lost.
3. Only `activePlayerId` can submit `selectAttribute`.
4. A round with a given `roundId` can never be resolved twice.
5. `MATCH_COMPLETED` and `MATCH_CANCELLED` are terminal; no further actions mutate state.
6. Sanitized per-player state never includes the opponent's current or upcoming cards prior to `REVEALING_CARDS`.

