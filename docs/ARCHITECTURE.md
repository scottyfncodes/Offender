# offender: Technical Architecture

**Status:** approach approved on 2026-11-29. No game code exists yet. When code lands, this
document is updated to describe what was built, not what was planned.

---

## 1. Platform and stack

A static, client-only browser game. No server, no accounts, no database.

| Choice | What | Why |
|---|---|---|
| Language | TypeScript, strict | The game is mostly data and rules. Types catch content mistakes (an activity naming a souvenir that does not exist) at build time. |
| Renderer | Three.js on WebGL 2 | Mature on iPhone Safari, small, no engine opinions to fight. WebGPU is not needed and is not yet a safe baseline on iOS. |
| Build | Vite | Fast, static output, code splitting per scene so the first load is only the title and the cell block. |
| UI | DOM and CSS over the canvas, no framework | Menus, dialogue, the board and the Book are text and layout, which the browser does better and more accessibly than a canvas. The UI is small enough not to need React. |
| Physics | None | Movement is a character on flat ground among walls: circle against segments on a 2D plane. A physics engine would be the largest dependency in the game for no gain. |
| Audio | Web Audio API directly | Four music states and a few ambience beds with crossfades. AAC and MP3 files for Safari. |
| Tests | Vitest for rules, Playwright for the running game | Playwright and Chromium are already in the build environment. |
| Hosting | Vercel, static | Connected already. Preview per pull request, production from `main`. |

Runtime dependencies: `three`. That is the whole list, and adding to it needs a stated
reason.

## 2. Shape of the code

Three layers with one rule between them: **rules never import rendering.**

```
src/
  core/        The kernel. No three.js, no DOM. Pure and deterministic.
    state.ts       GameState and its initial value
    save.ts        versioning, migration, validation, storage
    events.ts      typed event bus (what happened, for audio/UI/world to react to)
    rng.ts         seeded random numbers; never Math.random in rules
  sim/         The rules. Pure functions: (state, action) -> state + events.
    clock.ts  people.ts  economy.ts  cell.ts  dig.ts  plan.ts
    freedom.ts  recapture.ts  records.ts
  content/     Data only. Typed tables, no logic.
    people.ts  items.ts  activities.ts  destinations.ts  digsites.ts
    routes.ts  lines.ts  spots.ts
  world/       Three.js. Reads state, plays events, never decides anything.
    scenes/        cellblock, yard, laundry, undercroft, mainstreet
    character/     the one shared figure, its variants and its animation
    camera.ts  interact.ts  props.ts  lighting.ts
  ui/          DOM screens: title, HUD, dialogue, shop, board, book, summary
  input/       keyboard, touch, (later) gamepad -> intents
  audio/       music states, ambience, one-shots
  main.ts      boot and the mode machine
tests/         unit (sim, save) and e2e (the loop, in a browser)
```

Consequences worth the discipline:

- The entire game loop can be played by a test with no browser: feed actions to `sim`, assert
  on state. The loop invariants (nothing is lost on recapture; one afternoon cannot fit every
  activity) are unit tests over content tables.
- Adding a person, an activity or a souvenir is adding a row in `content/`, and the type
  checker says what else that row needs.
- Rendering can be reworked for performance or style without touching rules.

### Modes

One state machine owns what is on screen:

`title -> prison(block) <-> undercroft -> escape -> freedom -> recapture -> summary -> prison`

Each mode owns a scene, an input map, a HUD and a music state. Scenes load on demand and are
disposed on exit, which is what keeps memory inside iPhone limits.

## 3. Persistent state

One JSON document. Everything the player would be upset to lose is in it; nothing derived is.

```ts
interface SaveFile {
  version: number;          // schema version; bumped with a migration, never without
  savedAt: string;
  state: GameState;
}

interface GameState {
  meta:    { seed: number; createdAt: string; playSeconds: number };
  clock:   { day: number; block: 'morning' | 'afternoon' | 'evening' | 'night' };
  mode:    ModeSnapshot;                 // where to resume, including mid-afternoon
  player:  { cash: number; carrying: Record<ItemId, number>; shiftBest: number };
  people:  Record<PersonId, {
             met: boolean;
             friendship: number;         // points; level is derived
             knowsSecret: boolean;
             wishes: Record<WishId, 'unknown' | 'heard' | 'done' | 'delivered'>;
             spokenToday: BlockId[];
             flags: string[];
           }>;
  cell:    { owned: ItemId[]; placed: Record<SpotId, ItemId | null> };
  hidden:  { found: AreaId[];
             digs: Record<DigSiteId, { cleared: string; finds: ItemId[]; nightsWorked: number }>;
             restored: string[] };
  plan:    { routes: Record<RouteId, { known: boolean; watchedUntilDay: number }>;
             cover: PersonId | null;
             extras: ExtraId[] };
  freedom: { afternoons: number; secondsFree: number; longestSeconds: number;
             done: Record<ActivityId, { times: number; firstDay: number }>;
             places: Record<DestinationId, { visits: number }>;
             souvenirs: ItemId[] };
  file:    { entries: FileEntry[]; sentenceYears: number };
  news:    { unread: HeadlineId | null; seen: HeadlineId[] };
  settings:{ music: number; sound: number; reducedMotion: boolean; leftHanded: boolean };
}
```

Derived at read time, never stored: friendship level, notoriety level, what is for sale,
where everyone is this block, which Book pages are filled.

### Saving

- **Where:** `localStorage`, one key, with the previous good save kept under a second key.
- **When:** on every block change, every purchase, every placement, every activity finished,
  and on `visibilitychange` and `pagehide` (the only reliable "closing" signals on iOS).
- **Loading:** parse, validate the shape, run migrations up to the current version. If the
  newest save fails validation, fall back to the backup and say so. A save is never silently
  discarded.
- **Migrations:** an ordered list of `vN -> vN+1` functions. Every schema change ships with
  its migration and a test that loads a fixture of the old version.
- **iOS eviction:** Safari may clear on-device storage for a site not visited for seven days
  unless the game is on the Home Screen. Mitigations: ask for persistent storage, offer Add
  to Home Screen after the first return, and provide a save code to export and import.
  Optional cloud saves are a later decision and would be the first reason to add a server.

Treated as untrusted input: an imported save code and anything read from storage are
validated before use.

## 4. Rendering approach

The look is stop-motion (`ART_DIRECTION.md`). The constraints it is built within:

- **An adaptive third-person camera** (`ART_DIRECTION.md`, section 6): close behind when
  exploring, raised only in confined spaces, intimate in conversation, wide only for maps.
  Walls and ceilings between camera and character cut away, field of view and pitch adapt to
  portrait and landscape, mode changes are eased, and the player never has to manage it.
- **Stop-motion look, full frame rate.** Hand-made surfaces are computed in the shader from
  world position and cost almost nothing. Soft shadows and contact darkening are baked into
  the sets. Focus blur is for the title and conversations only. Input and camera are never
  stepped.
- **Lighting is mostly baked into the assets** (vertex colour or small lightmaps), plus one
  directional light. At most one real-time shadow map, replaced by soft contact shadows on
  weaker phones.
- **One character.** A single figure and animation set shared by everyone, varied by data:
  proportions, palette, hair, clothing, one prop. Faces are swappable decals so people can
  have expressions without facial rigs.
- **Props are instanced.** A cell block is six of the same cell.

### Budgets (the bar every scene is held to)

| Measure | Budget |
|---|---|
| First load to title, transferred | 2.5 MB or less |
| Any one scene, transferred | 3 MB or less |
| Draw calls on screen | 120 or less |
| Triangles on screen | 150k or less |
| Texture memory per scene | 48 MB or less; no texture over 1024 px |
| Pixel ratio | capped at 2 |
| Frame time | 16.7 ms target; never above 33 ms sustained |
| Input to movement | under 100 ms |

## 5. Input

Everything is an **intent** (move, act, back, open book, rotate), so each device is only a
mapping.

- **Touch:** a stick that appears under the left thumb wherever it lands; one context button
  on the right whose label says what it will do; tap a highlighted thing to walk to it and
  use it. Left-handed mirror in settings. Targets at least 44 pt, clear of the home
  indicator and notch.
- **Keyboard and mouse:** WASD or arrows, E or Space to act, Esc back, B for the Book, drag to
  turn the camera a little.
- **Gamepad:** later; it is one more mapping.

Nothing depends on hover, right-click, pointer lock or a keyboard.

## 6. Verification

What "done" means for any change:

1. **Rules:** unit tests for new or changed logic, including the invariants in
   [`VERTICAL_SLICE.md`](VERTICAL_SLICE.md).
2. **The game runs:** a Playwright script drives the real build through the affected part of
   the loop at phone and desktop sizes with zero console errors.
3. **It was looked at:** screenshots at 390 x 664 (iPhone browser), 390 x 844 and 1440 x 900
   are opened and judged, not merely captured.
4. **Budgets hold:** draw calls, triangles and transfer sizes are measured and reported.
5. **A person plays it:** each phase lists what only a human on a real iPhone can confirm.

Headless Chromium uses a software renderer, so frame rates measured there are relative, not
a promise about an iPhone. Reports say so.

## 7. Deliberately not built

Multiplayer, accounts, a backend, procedural world generation, pathfinding beyond simple
waypoints, a general physics simulation, a scripting language for content, an in-game
editor, analytics beyond anonymous visit counts (if approved).
