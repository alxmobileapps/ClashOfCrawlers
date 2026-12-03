# Clash of Crawlers: Tank Wars (Phase 1 prototype)

2 vs 2 tank battle: you + 1 ally bot vs 2 enemy bots (3 tank types per level). Unlimited respawns. Bases stay hidden until 10 total kills or 5 minutes, then appear in the back 25% of each half (kill leader gets the deeper spot). Destroy the enemy base to win.
- 100 single-player levels (bright themes, gets harder, unlock a new tank every 5 levels)
- 10 multiplayer arenas: vs bots, or Wi-Fi battles with up to 4 phones (Android + iPhone/iPad together, bots fill empty seats)
- 9x9 camera view that follows you, impenetrable shields so bases can only be hit up close, translucent minimap, works in portrait and landscape
- 50 tanks (01 Falcon to 50 Starwarden), balanced with X = Speed + 1.5×HP + 3×Power (incl. secondary damage) + 20×shell speed = 7,500 (±10) for every tank; secondary damage (rail pierce, splash) is 20% (see tank_stats_balance.csv); weapons: cannon, rail, rocket, flame, toxic, shock, ice; 4 unlocked at start, 1 more every 2 levels

## Files
- `www/index.html` – the game entry page; keep the adjacent art/ and music/ directories with it
- `src/` – source: `game.js` (logic), `shell.html` (screens/UI), `sprites50.json` (tank card art + in-game sprites), `build.py` (rebuilds www/index.html)
- `assets/sprites/` – card_XX.png (selection art), top_XX.png (in-game sprite) and side_XX.png (side view) for each tank

## Build on GitHub (no Android Studio / Xcode needed)
1. Make a new **private** repo (e.g. `alxmobileapps/ClashOfCrawlers`) and upload everything in this folder, including the hidden `.github` folder (easiest: GitHub Desktop, or drag the files in "Add file → Upload files").
2. Every push to `main` runs **Actions**:
   - **Android build** → download `clash-of-crawlers-android`: the `.apk` installs straight on a phone (for testing Wi-Fi battles), the `.aab` is for the Play Store.
   - **iOS build** → without signing secrets it only checks that the app compiles. With the secrets below it makes a signed `.ipa` for TestFlight.
3. Secrets (repo → Settings → Secrets and variables → Actions), same ones you use for your other apps:
   - Android: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
   - iOS: `IOS_P12_BASE64`, `IOS_P12_PASSWORD`, `IOS_PROFILE_BASE64` (App Store profile for `com.alxmobileapps.clashofcrawlers`), `IOS_TEAM_ID`

The `android/` and `ios/` projects are already set up (Wi-Fi permissions, iOS local-network keys, AdMob TEST app ids). Game changes go in `src/`; the workflows rebuild `www/index.html` themselves.
Orientation: the game works in both portrait and landscape, so no orientation lock is needed.

After editing `src/` files run `npm run build` then `npx cap sync`.

## Tanks & economy
- 3 free starter tanks (Falcon, Bastion, Scrapjaw). The other 47 unlock one every 2 levels, weakest ability first:
  Tier 1 3,000 coins · Tier 2 5,000 · Tier 3 8,000 · Tier 4 12,000 (rail snipers and the strongest rockets are last).
- An unlocked tank must be bought (permanent) or rented with a rewarded ad (1 battle). Only bought tanks can be upgraded.

## Rewarded ads (AdMob)
1. `npm install` (installs @capacitor-community/admob), then `npx cap sync`
2. Android: in `android/app/src/main/AndroidManifest.xml` the `com.google.android.gms.ads.APPLICATION_ID` meta-data is now Google's TEST id - replace it with your AdMob App ID
   iOS: `GADApplicationIdentifier` in `ios/App/App/Info.plist` (now Google's TEST id - replace with yours)
3. In `src/game.js` replace the TEST ids in `ADMOB_REWARDED_ID` with your Rewarded ad unit ids, then `python3 src/build.py` and `npx cap sync`
In the browser the game shows a 5-second stand-in ad instead.

## Store & diamonds
- New players start with 100 coins + 5 diamonds. Free diamonds: +1 for the first ★★★ on a level, +5 every 10 levels cleared (about 155 over the whole campaign).
- Diamonds buy coins (10💎 = 1,000🪙, bigger packs give a bonus) and unlock a tank before its level (50/80/120/200💎 by tier).
- Real-money products (prices are placeholders; the stores show local prices):
  - Consumable: dia_50 $0.99 · dia_120 $1.99 · dia_300 $4.99 · dia_700 $9.99
  - Non-consumable (tank bundles, owned forever): tanks_tier1 $2.99 (12 tanks) · tanks_tier2 $4.99 (12) · tanks_tier3 $6.99 (12) · tanks_tier4 $8.99 (11) · tanks_all $19.99 (all 47)
  - Non-consumable (⚡ Full upgrade, one per tank, maxes all 10 upgrades): fullup_<tank id> $0.99 each, e.g. fullup_t01 … fullup_t50 (50 products)
  - Tip: set a lower local price for the Philippines in Play Console / App Store Connect (e.g. ₱499–₱599 for tanks_all).
- Needs an in-app purchase plugin (e.g. RevenueCat or cordova-plugin-purchase). Set
  `window.ccBuy = (productId, done) => { ...; done(true) }` once the plugin is set up, and
  `window.ccRestore = done => done(['tanks_tier1', ...])` (owned bundle and fullup_ ids) for the Store's "Restore purchases" button (Apple requires it).

## Coins & upgrades
- Missions win: 60 + level, +10 per NEW ★ (first time only), ×1.25 vs Veteran / ×1.5 vs Elite bots; replaying a cleared level pays half (loss: 10 + level/10). Challenge: 100 win / 20 loss. A rewarded ad after any match doubles the coins.
- Maxing every upgrade on one tank costs about 18,700 coins.
- Challenge (real matches): every tank gets max power-up gear (3 planes, carry 3 of each, 3 stars, +50% duration); each player's +Speed/+HP/+Power and respawn upgrades still count.

## Daily reward & missions
- 7-day login calendar: 100🪙 · 150🪙 · 1💎 · 250🪙 · 300🪙 · 400🪙 · 3💎 (missing a day restarts at Day 1). Opens by itself once a day; also the 🎁 Daily button in the Store (red dot on STORE when something is waiting).
- 3 daily missions picked from 8 (win, destroy tanks, power-ups, airstrikes, mines, stars, play, charged-shot kills), 100–150🪙 each, +1💎 for finishing all 3.
- No other ads: the only ads are the opt-in rewarded ones (rent a tank for 1 battle, 2x coins after a match).

## Music
- Home, Garage/Upgrades, Store, Settings: "Industrial Cinematic", World map: "Crossing the Chasm" — both by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0. The credit must stay in the app (it is shown in Settings) and in the store listing is a good idea too.
- Battle: by genzbeats (Pixabay Content License).
- Files live in `www/music/` (80 kbps MP3); `python3 src/build.py` copies them from `src/music/`. Music has its own On/Off in Settings.

## Wi-Fi battles (Challenge → Wi-Fi Host / Wi-Fi Join)
How it works: one phone taps **Wi-Fi Host** and becomes the game server (it runs the battle). Friends on the **same Wi-Fi** (or the host's hotspot) tap **Wi-Fi Join** and pick the game from the list, or type the code (the host's IP) shown on the host's screen. Up to 4 players, 2 vs 2; bots fill the empty seats. Android and iPhone/iPad can play together. Each player brings their own tank and its upgrades; power-up holders are maxed for everyone (Challenge rules). On every phone your own team is shown in blue, coming from the left.

Everything is already set up in this package: the plugins are in `package.json`, `android/app/src/main/AndroidManifest.xml` has the Wi-Fi permissions and `usesCleartextTraffic="true"`, `ios/App/App/Info.plist` has `NSLocalNetworkUsageDescription`, `NSBonjourServices` (`_cocwars._tcp`) and `NSAllowsLocalNetworking`, and `capacitor.config.json` has `"android": {"allowMixedContent": true}`.

The first time, iOS asks "Allow to find devices on your local network?" – tap **Allow** (on host and guests).

Notes
- Port 47777 (TCP). Some office/school/hotel Wi-Fi blocks phones from talking to each other – use a phone hotspot instead.
- If the game list stays empty, type the code shown on the host screen.
- Keep the host phone's screen on: if the host leaves the app, the battle pauses for everyone; if the host quits, the battle ends. If a guest leaves, a bot takes over their tank.
- Testing in a browser: open `www/index.html?landev` in two tabs of the same browser (served from a local web server) – they connect to each other without Wi-Fi.
