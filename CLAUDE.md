# offender

*Wrong guy. Right attitude.*

A stealth roguelite in stylized 3D for the browser. A decent man, jailed for his double's crimes,
tries to walk out of prison every night in his slippers: ten rooms, one gate. Caught, he is back in
cell 14 with his noodles, a longer sentence and a front page.

The working title is **offender**, written in lower case everywhere it appears as a name.

**The one test for every decision:** does being caught make the player want one more night?

## Where things stand

Read `docs/ROADMAP.md` first: it names the current phase and what is and is not built.
Do not assume a system exists because a document describes it.

| Document | What it is |
|---|---|
| `docs/MASTER_PROMPT.md` | The owner's original brief, verbatim. The source of the game's identity. Never edit. |
| `docs/ASSESSMENT.md` | Phase 0 analysis, the proposals that depart from the brief, and the decision log. |
| `docs/GAME_DESIGN.md` | The living design. Update it in the same pull request as any change to how the game plays. |
| `docs/ARCHITECTURE.md` | Stack, code layout, state model, budgets. Describes what is built once code exists. |
| `docs/VERTICAL_SLICE.md` | The bar every release is measured against. |
| `docs/ROADMAP.md` | Where the game is, what the owner should answer by playing, what is next. |
| `docs/ART_DIRECTION.md` | The approved look as rules: stop-motion, materials, Norman, light, camera, the three visual languages, performance. |
| `docs/VISUAL_EXPLORATION.md` | The record of the eight looks and four camera distances that were considered. |
| `art-direction/` | The chosen frame (`target/`), the direction as data (`direction.json`) and the shot list (`shots.json`). |
| `tools/look-study/` | The rig that rendered the art direction studies. Not part of the game. |
| `public/look/` | The art direction pages, served at `/look/`. Not part of the game. |

## Design rules that do not bend

The owner asked on 2026-12-24 for "a legit prison break game" and lifted the earlier life-sim rules
(decision log, `docs/ASSESSMENT.md`). These hold now. If a change breaks one, raise it first.

1. **If he is lit, he is seen.** The light drawn is the sight used, from the same ray casts. Nothing
   sees him that the player cannot see seeing him.
2. **Every room can be crossed unseen**, both ways round and at every security level. The solver says so.
3. **One more night is one tap**, on screen without scrolling.
4. **A night is lost; nothing else is.** Noodles, upgrades, postcards and records are never taken.
5. **Everything about escaping is fiction**, and nobody is hurt.
6. **A trick changes what the player does**, not only a number.
7. **Short.** Rooms are seconds, nights are minutes.
8. **Every system feeds the night.** If it does not, it is not built.

## Tone

- Deadpan. The world is sincere, the situation is absurd, nobody winks.
- Short lines, plain words. People say less than they mean.
- Comedy lives in the gap between what happened and what was written down about it. Its
  target is absurd institutional bureaucracy, never the suffering of incarcerated people.
- A sincere moment is not followed by a joke.
- Never: violence as humour, sexual assault jokes, dehumanising stereotypes, or the real
  suffering of incarceration as a punchline. Inmates and officers are people first.
- People and place names in the docs are placeholders until the decision log says otherwise.

## Engineering rules

- **Rules never import rendering.** `src/core` and `src/sim` are pure, deterministic
  TypeScript with no three.js and no DOM. `src/world`, `src/ui` and `src/audio` read state
  and react to events; they never decide outcomes.
- **Content is data.** Rooms are text maps with routes, tricks and upgrades are rows, and every line
  is in `src/content/words.ts`. A new room must pass the solver in `tests/`.
- **No `Math.random` in rules.** Use the seeded generator so every outcome is reproducible.
- **Saves are sacred.** Any change to the shape of `GameState` bumps the save version and
  ships with a migration and a fixture test of the previous version. A save is never
  silently dropped. Imported saves are untrusted input and are validated.
- **Dependencies:** `three` at runtime and nothing else without a stated reason.
- **One material, merged meshes.** Everything is drawn by `handmade()` in
  `src/world/handmade.ts`; shapes are added through `Builder`, which bakes colour and material
  kind into vertices and merges each part into one mesh. Do not add per-object materials or
  texture files for the set; add a slot to `PALETTE` and a kind if a new surface is needed.
- **Sound is synthesised** in `src/audio/audio.ts`. No audio files without a stated reason.
- **Budgets are in `docs/ARCHITECTURE.md`** and apply to every scene. iPhone Safari is the
  reference device: one-thumb portrait play, 44 pt targets, safe areas, audio only after a
  tap, pixel ratio capped at 2.
- **Art is held to `docs/ART_DIRECTION.md`.** The world is stop-motion: hand-made clay, felt
  and worn paint under warm practical light, handmade without sanitising the place, and Norman
  human rather than goofy. Sketchbook is Norman's hand (the Book of Freedom); Block print is
  the institution's (the File, forms, the newspaper). Do not introduce a colour, material or
  shape language outside that document. Generated assets go in this repository's own asset
  folders with their source recorded.
- **Stop-motion is an aesthetic, not a frame rate.** Input and camera are never stepped or
  delayed. Mobile browser performance comes first: bake what can be baked, and keep lens
  effects for moments that are not movement.

## Commands

```
npm run dev      local server
npm test         the rules (Vitest)
npm run build    type-check, then build to dist/
npm run e2e      play the built game in Chromium at phone and desktop sizes (screenshots in e2e/out/)
```

`window.__game` is a small hook for the end-to-end script (state, mode, room, `play(id)`, `hands(fn)`,
`skip`, `fail`). Keep it working.

## How work ships

1. Work happens on a feature branch and reaches `main` only through a pull request. Vercel
   (team HaveAnApp, project `offender`) builds a preview for each pull request and serves
   production from `main`.
2. Before a pull request is merged: unit tests pass; the real build has been driven through
   the affected part of the loop in a browser at phone and desktop sizes with no console
   errors; screenshots have been opened and judged against the art direction; budgets have
   been measured.
3. Every pull request says what was verified and how, what was not, and what only a person
   on a real iPhone can confirm. Never report a score, test or check that was not run.
4. After merge, give the owner the live URL. The owner reviews by playing the live build.
   Approved for the product: anonymous, cookieless visit counts, and a subtle "by HaveAnApp"
   credit linking to https://haveanapp.com.
5. Depth before breadth. Tune what is there before adding to it.
6. Passing checks do not mean the game is fun. Pass the questions in
   `docs/ROADMAP.md` to the owner and wait for the answers before building on top.
7. A change in scope, or anything that departs from `docs/GAME_DESIGN.md`, is proposed
   first and recorded in the decision log in `docs/ASSESSMENT.md` once approved.

## Standard

The owner's bar is high and specific: impeccable taste, a critical eye, and judgement of the
finished experience rather than the feature list. Fewer things, finished properly. If
something looks or feels generic, it is not done.
