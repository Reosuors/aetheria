# Aetheria — Blade of the Violet Star

A Genshin-**style** 3D action game for mobile (Three.js + Capacitor → Android APK).
Not Genshin graphics — an original low-poly anime open world that runs smoothly on a phone.

## Play / test locally
Serve the `www/` folder with any static server, e.g.:

```sh
cd www && python3 -m http.server 8000
# open http://localhost:8000  (desktop) or http://<your-pc-ip>:8000 on the phone (same Wi-Fi)
```

Controls: WASD + mouse drag camera, SPACE jump, click/J attack, SHIFT sprint.
On touch: left virtual joystick, drag right side for camera, ATK / JUMP buttons.

## The game
- Third-person anime swordsman (Kael) with procedural walk/run/jump/sword animations
- Big open world: rolling hills, instanced trees/rocks/flowers/grass, a village,
  a pond, rim mountains with snow caps, drifting clouds, fog
- Combat: shadow slimes (13 normal + 2 bosses) that aggro, chase and attack;
  HP bars, damage numbers, crits, knockback, particles, death/respawn
- Exploration: 12 Violet Star shards, 6 treasure chests, objective HUD, live minimap
- Scenes: title screen → opening camera sweep → gameplay
- All sound synthesised with WebAudio (SFX + ambient music loop), no audio files

## Gacha — Moon Portal Wish (original system)
- Currency: **Star Crystals**, earned in-game only (monsters 25–42, bosses 220,
  chests 200, star shards 50; start with 500). No real money.
- Single wish 💎100 · 10-wish 💎900 (discounted, guarantees ★★★★+)
- Rates shown in-game: ★★★★★ 3% · ★★★★ 15% · ★★★ 82%
- **Visible Luck Meter**: fills with every wish; at 50/50 the next wish is a
  guaranteed ★★★★★ (resets on any 5-star) — no hidden pity
- One **free wish per day**
- Pull pool (26 items, all functional in gameplay):
  - 11 weapons — visible blade colour/glow on Kael, real attack stats
  - 8 companions — floating followers that shoot enemies (Luna also heals)
  - 7 skins — outfit palette swaps
- Duplicates → upgrade shards (★3 +5, ★4 +20, ★5 +60); level weapons/companions
  to Lv.5 for +damage/+power
- Pull animation: the screen darkens, a glowing **purple moon portal** opens,
  a rarity-coloured beam fires (legendary = violet), then card-flip reveals
- Collection screen (🎒 BAG) to view/equip/level everything
- Progress (crystals, pity, collection, equipped, free-wish date) persists in
  `localStorage`

## APK build
The repo is text-only: the Android project is generated in CI
(`npx cap add android`, app id `com.reosuors.aetheria`), the custom icon and
splash are injected from `assets/*.b64`, and the debug APK is built with
Gradle. Pushing to `main` (or running the "Android APK" workflow manually)
builds the APK and publishes it as the `v1.0.0` GitHub release
(`app-debug.apk`, debug-signed).
