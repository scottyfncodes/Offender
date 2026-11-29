# offender: Technical Architecture

Describes what is built. Last updated with the first playable slice (Phase 1): Norman's cell and
the corridor outside it.

---

## 1. Platform and stack

A static, client-only browser game. No server, no accounts, no database.

| Choice | What | Why |
|---|---|---|
| Language | TypeScript, strict | The game is mostly data and rules. Types catch content mistakes at build time. |
| Renderer | Three.js on WebGL 2 | Mature on iPhone Safari, small, no engine opinions to fight. |
| Build | Vite | Static output; the 3D world is a separate chunk fetched while the title is on screen. |
| UI | DOM and CSS over the canvas, no framework | Menus, captions, conversations and documents are text and layout. |
| Physics | None | A circle against boxes on a flat floor (`src/sim/move.ts`). |
| Audio | Web Audio API, synthesised | Room tone, corridor hum, birds, crickets, footsteps and the radio are oscillators and noise. Nothing to download; works after one tap on iOS. |
| Tests | Vitest for rules; a Playwright script for the running game | |
| Hosting | Vercel, static (`vercel.json`) | Preview per pull request, production from `main`. |

Runtime dependencies: `three`, pinned. Adding another needs a stated reason.

```
npm run dev        local server
npm test           the rules (Vitest)
npm run build      type-check and build to dist/
npm run e2e        drive the built game in Chromium at phone and desktop sizes; screenshots in e2e/out/
```

## 2. Shape of the code

One rule between the layers: **rules never import rendering.**

```
index.html         The first screen (the booking photograph) as plain HTML, visible before any script runs
src/
  main.ts          Boot: title, save detection, fetches the world in the background, starts it on Begin
  game.ts          Joins everything up: input -> rules -> puppets -> camera -> sound -> picture
  core/
    state.ts       GameState and its first value
    save.ts        Versioning, validation, migration, backup
  sim/             Pure and deterministic. No three.js, no DOM.
    move.ts        How he moves, and what he cannot walk through
    act.ts         What happens when he does something: (state, place) -> new state + effects
  content/         Data and words only
    layout.ts      Where walls, furniture and people are, in metres
    places.ts      The things in reach, where to stand, what the button says
    lines.ts       Everything anyone says or thinks
  world/           Three.js. Reads state, shows effects, decides nothing.
    handmade.ts    The one material, the noise texture, and the builder that merges shapes into meshes
    set.ts         The cell, the corridor, Walt's cell
    puppet.ts      Norman, Doyle, Walt: jointed clay, driven by rules of posture, not keyframes
    camera.ts      The director: behind, raised, talk, look, and the eased changes between them
    light.ts       Morning, evening, night
    sky.ts         The painted town beyond the window
  ui/              hud.ts (chips, the one button, captions, conversations), documents.ts, style.css
  input/input.ts   Keyboard and a touch stick, reduced to "that way" and "do it"
  audio/audio.ts   The synthesised sound of the place
tests/             Unit tests of core and sim
e2e/slice.mjs      The whole slice, played by a script
tools/look-study/  The rig that rendered the art direction studies. Not part of the game.
public/look/       The art direction pages (first-screen designs, the eight looks). Served at /look/.
```

What this buys:

- The slice can be played by a test with no browser: feed places to `act`, steps to `move`, and
  assert on state. The "nothing is ever taken away" rule is a property test.
- Adding a thing to do is a row in `places.ts`, a case in `act.ts` and its lines.
- The picture can be reworked without touching rules.

## 3. Persistent state

One JSON document in `localStorage`, validated on the way in.

```ts
interface GameState {
  version: number;                                   // SAVE_VERSION, currently 1
  meta: { createdAt: string; playSeconds: number };
  day: number;
  time: 'morning' | 'evening' | 'night';
  norman: { x: number; z: number; yaw: number };
  cell: { lampOn: boolean; radioOn: boolean; plantWatered: boolean };
  seen: Record<string, boolean>;                     // things he has done or seen at least once
  talks: Record<string, number>;                     // who has spoken how often in this block
  settings: { sound: boolean };
}
```

- **When:** after every action, every few seconds while walking, on rest, and on
  `visibilitychange` and `pagehide`.
- **Backup:** the previous good save is kept under a second key. A damaged newest save falls
  back to it and says so in the game. A damaged save is never treated as "no save".
- **Validation:** anything read from storage is untrusted. `validate` rebuilds a clean state
  field by field and drops whatever it does not know.
- **Migrations:** `MIGRATIONS` in `save.ts`, one function per version step. Any change to the
  shape of `GameState` bumps `SAVE_VERSION` and ships with its migration and a fixture test.
- **iOS:** Safari may clear storage for a site not visited for seven days unless it is on the
  Home Screen. The game has a manifest and icons so it can be added. Export and import of a
  save code, and a prompt to add to the Home Screen, are not built yet.

## 4. How the picture is made

The look is stop-motion (`ART_DIRECTION.md`). How it is afforded on a phone:

- **One material draws everything** (`handmade.ts`). Each vertex carries its colour and what it
  is made of (clay, felt, wood, paint, concrete, metal, ceramic, paper). The fragment shader adds
  the hand: an uneven pressed surface, colour that is never flat, wear on painted walls near the
  floor and at shoulder height. All of it comes from one 256 px tiling noise texture, looked up
  by world position with three samples, so nothing is unwrapped and there are no texture files.
- **Shapes are merged.** The builder bakes colour and material into vertices and merges every
  shape of an architectural part into one mesh. The whole set is about fifteen draw calls; each
  puppet is six.
- **Nothing has a true edge.** Vertices are nudged a few millimetres by their position when a
  model is built. This costs nothing at run time.
- **Walls step aside as a screen of dots.** When the camera is raised, the cell front, the door
  and the ceilings fade with a dither pattern in the shader: no transparency sorting. They still
  cast shadows, so the light in the room does not change.
- **Light:** one directional light with a soft shadow map (1024 px on touch devices, 2048 px
  otherwise), a hemisphere light, and five point lights without shadows. Neutral tone mapping,
  so the palette keeps its colours.
- **Lens:** a vignette and film grain as a CSS layer over the canvas. No post-processing pass.
  Shallow focus, used in the studies, is not in the game.
- **Staying smooth:** pixel ratio is capped at 2 and drops in steps of 0.25 (to 1 at the
  lowest) if frames take longer than about 21 ms for a second and a half; it climbs back when
  there is room. Movement is integrated in steps of at most 1/30 s, so a slow frame never
  becomes slow motion or lets him through a wall.

### Budgets, and where the slice stands

| Measure | Budget | Slice (measured in headless Chromium) |
|---|---|---|
| Draw calls on screen | 120 or less | 16 to 27 |
| Triangles on screen | 150k or less | 58k to 98k |
| First load to title, transferred | 2.5 MB or less | about 0.15 MB (HTML, CSS, fonts, the title photograph) |
| The world chunk | 3 MB or less | 0.14 MB gzipped, fetched behind the title |
| Texture memory | 48 MB or less | one 256 px noise texture and three 1024 px painted skies |
| Pixel ratio | capped at 2 | capped at 2, adaptive |
| Frame time | 16.7 ms target | **not measured on a phone**; the build environment renders in software |

## 5. Camera

`camera.ts` implements the approved adaptive camera as four shots and eased changes between
them (1.05 s, smoother-step). Within a shot it follows a fraction behind him.

| Shot | When | Notes |
|---|---|---|
| `behind` | In the corridor | Keeps to the corridor's length and swings round once he has committed to walking the other way. |
| `raised` | In the cell | Above the door; the cell front, door and ceilings step aside. Higher and wider on a tall phone. |
| `talk` | In conversation | Over his shoulder, far enough to the side that his head frames the other person. |
| `look` | At the window | His own view of the town, on tiptoe. |

The direction that "up" means on the stick is fixed at the moment the stick is first pushed and
held until it is released, so a change of shot never turns him round mid-stride.

## 6. Input

`input.ts` reduces every device to a direction and an action.

- **Touch:** drag anywhere to walk. A stick appears under the thumb and follows it; 52 px of
  travel is full speed, with a 14% dead zone. One labelled button at the lower right.
- **Keyboard:** W A S D or arrows, E to act (always, whatever has focus), Space and Enter to act
  unless a button has focus, Esc to pause or step back.
- A mouse drag also works as the stick.

## 7. Verification

What "done" means for a change:

1. `npm test` passes, including new tests for new or fixed rules.
2. `npm run build` passes (it type-checks first).
3. `npm run e2e` passes: the built game is played through at phone and desktop sizes with no
   page errors, console errors or failed requests, and within the draw-call and triangle budgets.
4. The screenshots in `e2e/out/` have been opened and judged against the art direction.
5. The pull request says what only a person on a real iPhone can confirm.

The end-to-end script uses `window.__game`, a small read-mostly hook the game exposes for
tests (state, mode, shot, body, place in reach, `teleport`, `act`).

## 8. Deliberately not built

Multiplayer, accounts, a backend, procedural generation, pathfinding, a physics engine, a
scripting language for content, an in-game editor, a post-processing stack, audio files.
