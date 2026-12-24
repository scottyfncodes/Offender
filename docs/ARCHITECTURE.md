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
| Draw calls | 120 | 65 at most over the 18 rooms, sampled at rest |
| Triangles | 150k | 105k at most |
| Script, compressed | 250 kB | about 190 kB |
| Frame | 60 fps on iPhone 13 | **not measured on a phone** |

Pixel ratio is capped at 2 and drops in steps when frames run long.

## 6. Verification

`npm test`: a breadth-first solver over time and space crosses every room unseen, then its plan is
replayed in the real rules. `npm run e2e` plays the build with real touches and keys, using
`window.__game` to skip rooms the solver has already proven.
