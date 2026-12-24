# offender: Technical Architecture

TypeScript, Vite, Three.js 0.170 (the only runtime dependency). Static, on Vercel. Saves on the device.
No textures, models or audio files for the game itself: everything is built and synthesised in code.

## 1. Shape of the code

```
src/core     state, saves, seeded random. Pure.
src/sim      the rules. Pure and deterministic: no three.js, no DOM, no clock, no Math.random.
  grid.ts    the map: what is solid, what blocks sight, ray casts, routes, collision
  room.ts    one room: Norman, guards, cameras, searchlights, dogs, noise, everything he can do
  run.ts     a night: which rooms, pay, tricks, being caught, getting out, the shop
src/content  rooms as text maps, tricks and upgrades, every word that is said
src/world    the picture. Reads the room, answers its events, decides nothing
  handmade.ts  the one material, and Builder, which bakes shapes into merged meshes
  stage.ts     a room's set from its map; view.ts everything that moves in it, the camera and light
  places.ts    cell 14 between nights, and the pond; puppet.ts the people
  pacer.ts     whether to draw this frame, and how sharp. Pure and tested
src/ui       paper over the picture (ui.ts), block-print icons, styles
src/audio    synthesised sounds and a tune that shifts gear with the alarm
src/input    touch, keys, one interface
src/game.ts  joins hands to rules, rules to picture and sound, and one night to the next
```

## 2. The frame

Rules step at a fixed 1/60 s. The picture interpolates between the last two steps, so it is smooth
at any refresh rate and a night is the same on every device. `room.drain()` hands events to view,
sound and interface.

## 3. Light is sight

Each torch, camera and desk lamp is a fan of ray casts from `grid.cast`, the same call the guard
sees with. The view writes the distances to a small float texture and the material draws the cone
from it, so shadows behind crates are exact and there are no shadow maps per torch. Ceiling lamps
are baked to a small texture when a room is built. One moonlight casts real shadows.

## 4. State

`GameState` version 2: night, sentence, noodles, upgrades, escapes, level, records, daily, postcards,
settings, and `run` while a night is on. Saved at every join between rooms, on pause and on hiding
the tab, with a backup; validated on load. Version 1 saves (the life sim) migrate. A reload puts him
at the start of the room he was in.

## 5. Budgets

| | Budget | Measured (0.2) |
|---|---|---|
| Draw calls, shadow pass included | 120 | 117 in the drying room, 50 to 69 in five others |
| Triangles, shadow pass included | 150k | 76k to 114k over the same six rooms |
| Script, compressed | 250 kB | about 195 kB |
| Frame | 60 fps on iPhone 13 | **not measured on a phone** |

**Staying smooth** (`world/pacer.ts`, kept from the first phone playtest): frames are judged against the
display's own rhythm, not a fixed number of milliseconds. It gives up sharpness in steps, wins it back
by probing, treats Low Power Mode's 30 Hz as the display, and falls back to an even 30 fps. Shadows are
redrawn every other frame. Nothing is drawn behind the pause menu, the cards or the paper.

**On a phone**: `/?perf` shows and copies a report (`&ratio=1.5`, `&fps=30`, `&lens=0` to compare).
`npm run perf` gives draw calls, triangles and script time for each wing in Chromium.

**Walking** (`room.ts`, accepted on a phone on 2026-11-30, preserve it): he walks the way he faces. Turns
are eased, speed is kept for small ones and given up for large ones, a turn right round is a pivot. A
push that would clip the corner of a one-square gap is eased through it (`squeeze`).

## 6. Verification

`npm test`: a breadth-first solver over time and space crosses every room unseen, then its plan is
replayed in the real rules. `npm run e2e` plays the build with real touches and keys, using
`window.__game` to skip rooms the solver has already proven.
