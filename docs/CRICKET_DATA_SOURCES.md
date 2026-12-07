# Wicket Royale — Cricket Data Sources & Attribution

## Permitted Open Data Sources Used

1. **Wikipedia (`en.wikipedia.org/w/api.php`)**
   - **Data Used:** Structured `{{Infobox cricketer}}` career statistics (Test, ODI, T20I), player roles, batting/bowling styles, dates of birth, and international spans.
   - **License:** Creative Commons Attribution-ShareAlike 4.0 (CC-BY-SA 4.0).
   - **Attribution:** Statistics sourced from Wikipedia contributors under CC-BY-SA 4.0. Source URL stored per player in `cricket_players.statsSourceUrl`.

2. **Wikidata (`query.wikidata.org/sparql`)**
   - **Data Used:** Verified international cricketer entity discovery (`Q12299841`), ESPNcricinfo external IDs (`P2697`), and competition category metadata.
   - **License:** Creative Commons Zero (CC0 1.0 Public Domain Dedication).

3. **Wikimedia Commons (`commons.wikimedia.org`)**
   - **Data Used:** Verified player photographs where available under CC-BY-SA, CC-BY, or Public Domain licenses.
   - **Fallback:** Players without an openly licensed Wikimedia Commons photo display a neutral SVG silhouette (`/images/default-player.svg`).

## Restricted Sources (Not Scraped)
- **ESPNcricinfo, Cricbuzz, ICC Official:** Not scraped due to terms-of-use and anti-bot/commercial redistribution restrictions.

