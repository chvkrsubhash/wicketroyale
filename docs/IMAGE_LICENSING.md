# Wicket Royale — Image Licensing & Attribution

- All real player photographs are retrieved via Wikipedia/Wikimedia Commons APIs and stored with `imageUrl`, `imageSource`, `imageLicense`, and `imageAttribution` in `cricket_players` and `image_licenses`.
- No images are scraped from Google Images, ESPNcricinfo, Cricbuzz, or ICC.
- If no permitted Wikimedia Commons photograph is available for a player, `/images/default-player.svg` (neutral silhouette) is used alongside the player's real name, country, and verified statistics.

