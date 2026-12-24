# offender: Initial Assessment

Phase 0 deliverable. Written before any code exists, against the brief in
[`MASTER_PROMPT.md`](MASTER_PROMPT.md). Nothing here is built yet.

**Status of this document:** approved with refinements on 2026-11-29. The answers are in
section 7. Sections 1 to 6 are kept as written at the time; where an answer changed a proposal,
section 7 wins. The living design is [`GAME_DESIGN.md`](GAME_DESIGN.md).

---

## 1. Repository findings

The repository was empty: no commits, no code, no assets, no default branch, no deployment.
That makes every technical choice free and means there is no "established development
workflow" yet. This phase establishes one (see [`ROADMAP.md`](ROADMAP.md) and `/CLAUDE.md`).

Connected and usable from the build environment: GitHub (this repository only), a Vercel
account (static hosting and per-PR previews), headless Chromium with Playwright, and the
GITCRAFT studio tools (audio, materials, 3D via Blender on demand, PLAYCRAFT and PIXELCRAFT
evaluators).

## 2. Verdict

The concept is strong and worth building. It has something most cozy games lack: a built-in
reason for two tempos to exist in one game, and a reframing of failure (recapture) as the
punchline and the homecoming. The title and taglines already have a voice.

The brief is also three games wide. Read literally, it describes a life sim, a
metroidvania-style dig-and-discover game and a timed minigame collection, each with its own
content appetite. The job of the slice is not to build a little of everything. It is to prove
one claim: **that leaving and coming home each make the other better.** Everything below is
organised around that.

## 3. Strengths

1. **One emotional idea, stated plainly.** Small pleasures matter. Every system can be tested
   against it.
2. **Contrast is structural, not decorative.** Slow inside, quick outside. The brief already
   knows the urgency must come from appetite and never from threat.
3. **Recapture as reward** removes the fail state from a genre (escape games) that is defined
   by one. This is the most original decision in the brief.
4. **Natural mobile session shape.** A day in prison and an afternoon outside are both short,
   closed units.
5. **Content is data.** NPCs, activities, souvenirs, dig sites and destinations are all
   table-shaped. The game can grow by adding rows, which suits incremental development.
6. **The comedy engine is reusable.** "Innocent act, read as sinister" generates recapture
   vignettes, reputation, newspaper headlines and NPC attitudes from the same input.

## 4. Contradictions in the brief, and how I propose to resolve them

| # | Tension | Resolution |
|---|---------|------------|
| A | "Open-world" vs "smaller, self-contained destinations" and "one small prison area" | Drop "open world" as a descriptor. OFFENDER is a **small, dense world that deepens**. Scale comes from layers revealed in familiar places, not from area. |
| B | Cozy and unpressured vs "race against the clock" | **There is exactly one ticking clock in the game, and it is outside.** Prison time advances only when the player chooses (section 5.2). The contrast is then total, which is what principle 8 asks for. |
| C | A home you love vs a place you plan to leave | He never escapes *from* anything. He goes out *for* something, usually for someone, and he comes back with it. Motivation is desire and friendship, never aversion (section 5.1). |
| D | Escapes must be "earned" vs recapture is inevitable and costs nothing | Preparation does not buy survival. It buys **a better afternoon**: more time, more pocket money, a better starting spot, a new destination. A lazy plan still works; a clever one is richer. |
| E | Oblivious protagonist vs a player who must feel clever | The player *is* his quiet competence. Nobody in the fiction credits luck: inmates and authorities read every clever thing the player does as proof of a mastermind. The joke lands on the world's reading of him, never on the player's solution. |
| F | A "substantial" economy vs "do not require participation in every activity" | Several small, independent ways to earn; any one is enough. Money matters because of what it is *for*: the cell, gifts, and pocket money for the afternoon out. |
| G | Third-person 3D vs cells as key spaces vs iPhone Safari | A free orbit camera fails inside a 2 x 3 m cell and needs a second thumb on a phone. A **diorama camera** (elevated follow, cutaway walls) solves both and delivers the "handcrafted miniature" look the art direction asks for (section 5.3). |
| H | Completionist journal vs "not a checklist simulator" | The Book of Freedom is a scrapbook. Undiscovered things are blank spaces with a hint of shape, never a numbered list, and there is no percentage on its cover. |
| I | Recurring escapes vs "escape as a culmination of puzzle-solving" | A puzzle solved once cannot be a culmination the tenth time. Routes are discovered once and kept forever; each *use* needs a light, varied plan (section 5.5). |

## 5. Design proposals that go beyond the brief

These are the places where I am adding or changing design rather than transcribing it. Each
needs approval (section 6).

### 5.1 Wishes: the link that makes the loop a loop

The brief says freedom rewards "should enrich prison life" but only lists souvenirs and XP.
That is decoration and a number. It will not carry a loop.

**Proposal:** every friend inside has things they miss. Walt used to feed the ducks with his
wife. Someone wants to know if the bakery still does the cinnamon rolls. Someone has never
seen the new cinema. These are **wishes**. Fulfilling one outside (do the thing, bring back
the proof or the pastry) is the largest friendship gain in the game and is what opens a
person up: their story, their hidden-prison identity, their part in a future plan.

This gives each afternoon a purpose the player chose for a reason they care about, turns the
activity list into decisions ("the matinee for Teaspoon, or three small things for me?"), and
supplies the "occasional emotional moments beneath the comedy" without a single cutscene.

### 5.2 Prison time is blocks, not a clock

A real-time day with schedules (the Stardew model) creates exactly the pressure the brief
wants to keep outside the walls, and it is the most expensive possible NPC system.

**Proposal:** a day is four blocks: **Morning** (work), **Afternoon** (yard), **Evening**
(cell block), **Night** (lights out). NPCs have one place and one mood per block, from a
table. The block ends when the player ends it (clock out, head in, go to bed). Limits are
per activity (one shift a day, one real conversation per person per block, a fixed number of
dig strikes a night), not per minute. Schedules stay "recognizable", cost almost nothing to
simulate, and are fully deterministic.

### 5.3 The diorama camera

Third-person, elevated, following, with walls that cut away around the character. One thumb
moves; the camera frames itself per room; an optional gentle rotate is available but never
required. Portrait and landscape are both first-class on a phone, with portrait tuned for
one-handed play.

This is a narrower reading of "third-person" than a free orbit camera. I recommend it
because it is better for this game on every axis that matters here: it works in a cell, it
works on an iPhone, it controls sight lines (so a small world can be dense and beautiful),
and it is the look.

### 5.4 The File: the authorities' version

The brief wants a legendary reputation for things he never did. **Proposal:** every freedom
run writes two records. The **Book of Freedom** says what happened ("Fed the ducks. Had a
coffee."). **The File** says what the authorities concluded ("Met six known associates at a
waterfront location. Exchanged an unknown substance."). The File *is* the reputation system:
it grows a notoriety level that changes how inmates treat him and what they will trust him
with, and it adds to a **sentence counter** that only ever goes up and means nothing
(*Sentence: 412 years*). The doppelgänger's real crimes arrive as a newspaper under the cell
door after each return, always committed somewhere he demonstrably was not.

This replaces three generic systems from the brief (reputation, achievements, freedom XP as a
bare number) with one that is specific to this game.

### 5.5 Routes are permanent; plans are per trip

A **route** is found once through relationships, digging and connecting clues, and is never
lost. Each **trip** needs a plan pinned to the board in the cell: a route, a **cover**
(someone or something that explains your absence) and optionally **extras** (pocket money, a
civilian jacket, a tip about what is on in town). Requirements can be met in more than one
way and in any order. After a return, the route used is "watched" for a day or two, which is
the game's polite way of asking the player to enjoy being home.

### 5.6 Digging is a close-up, not a traversal mechanic

Free-form 3D excavation is a large engineering problem and reads badly on a phone.
**Proposal:** a dig site is a **wall you work at**, shown close: a layered grid of packed
earth, clay and stone with things buried in it by the people who dug here before. A night
gives a fixed number of quiet strikes. Sites are finite and hand-authored, every site ends
in a discovery, and what limits you is the night, never a resource. No ore, no stamina bar,
no grind.

### 5.7 The cell is curated, not simulated

Free placement with rotation and collision is fiddly on touch and usually looks worse than
the designer's version. **Proposal:** the cell has named **spots** (three wall spaces, a
shelf, the sill, the floor by the bed, the bed itself, the desk) and the player chooses what
lives in each. It always looks good, it is a one-thumb interaction, and it turns the cell
into the museum the brief describes.

### 5.8 Things I recommend cutting or deferring

| From the brief | Recommendation | Why |
|---|---|---|
| Skills | Cut from the slice | A levelling number per activity adds bookkeeping, not play. Mastery can show as better pay tiers on the one job. |
| Achievements | Fold into the Book ("firsts") and the File | A separate achievement list is the checklist the brief warns against. |
| Crafting | Defer | No proof-of-loop value. Returns with the workshop. |
| Photographs | Defer | Souvenirs already carry the memory. A photo mode is a good later feature. |
| Opening cinematic | Replace with a short "exhibits" sequence | Four evidence cards presented by a prosecutor (Exhibit A: man holding briefcase) tell the same joke for a fraction of the cost and suit the deadpan. |
| Weather, seasons, festivals | Two variants only in the slice | Enough to prove "the same place can differ"; the rest is content for later. |
| Multiple escape scenarios | One route, with flexible requirements | Proves non-linearity without doubling the puzzle content. |
| Cafeteria, library, workshop, visitation, administration | Defer | One job, one shop and one yard prove the daytime loop. |

## 6. Decisions requiring creative approval

Recommended answer first in each case.

1. **Scope and order.** Build the vertical slice in [`VERTICAL_SLICE.md`](VERTICAL_SLICE.md),
   in the risk-first order in [`ROADMAP.md`](ROADMAP.md) (the freedom run is built second,
   before the life sim, because it is the mechanic the game stands or falls on).
2. **Camera and controls.** Diorama camera, one-thumb play, portrait and landscape (5.3).
   *Alternative: free orbit camera, landscape only on phones.*
3. **Prison time in blocks** (5.2). *Alternative: a running clock.*
4. **Wishes** as the heart of the loop (5.1).
5. **The File and the sentence counter** (5.4). The counter is the one joke I want you to
   look at twice: a sentence that inflates into the hundreds of years is cartoon logic and
   aimed at the institution's paperwork, but it does sit near real suffering. I think it
   stays on the right side. Say no and it goes.
6. **Slot-based cell** (5.7) and **close-up digging** (5.6).
7. **Cuts and deferrals** (5.8).
8. **Technical approach:** TypeScript, Vite and Three.js as a static browser game, saves on
   the device, deployed on Vercel ([`ARCHITECTURE.md`](ARCHITECTURE.md)).
9. **Working names**, all placeholders until you say otherwise: the prison is *Mossgate
   Correctional*, the town below it is *Lower Mossgate*, the protagonist is *Norman Pell*,
   and the man he resembles is known only as *The Nightingale*.
10. **The look.** Not decided in words. After approval the first thing you see is a page of
    six to eight renderings of the same key scene in different styles, then three designs of
    the real first screen with app icon options. You pick; nothing is built until you do.
11. **Repository workflow.** The repository has no `main`. I propose creating `main` from
    this foundation commit, then one pull request per phase into `main`, merged after
    verification, with Vercel serving production from `main` and a preview per pull request.
    This needs your go-ahead because it creates the default branch and a Vercel project.
12. **Small product decisions from the production plan:** anonymous cookieless visit counts
    (HaveAnApp Pulse) yes or no; the quiet "by HaveAnApp" credit on the title or pause screen
    yes or no; no paid services (recommended).

## 7. Decision log

### 2026-11-29: the plan, approved with refinements

| # | Decision | Answer |
|---|---|---|
| 1 | Scope and order | **Approved**: the reduced vertical slice, built risk-first. |
| 2 | Camera | **Explore, with a condition.** The diorama camera may be explored, but the game must feel like inhabiting a character and his surroundings, not managing a miniature prison. The visual exploration must show several camera distances. The camera is chosen with the look (see `VISUAL_EXPLORATION.md`). |
| 3 | Four-block day | **Approved.** |
| 4 | Wishes | **Approved, with a limit.** Wishes are the heart of the loop but not every freedom run is a delivery. Players must also be free to explore, find secrets, follow their own interests or simply enjoy being out. |
| 5 | The File and the sentence counter | **Approved.** The humour targets absurd institutional bureaucracy, never the suffering of incarcerated people. |
| 6 | Slot-based cell, close-up digging | **Approved** as part of the reduced slice. |
| 7 | Cuts and deferrals | **Approved.** |
| 8 | Technical approach | **Approved**: TypeScript, Vite, Three.js, static, saves on the device, Vercel. |
| 9 | Working names | The working title is **offender**, written in lower case. Other names remain placeholders. |
| 10 | The look | In progress: eight looks and four camera distances are presented at `/look/`. Three first-screen designs and app icon options follow the pick. No gameplay is built before the visual direction is approved. |
| 11 | Repository workflow | **Approved**: `main` created from the documentation commit; one pull request per phase with a preview deployment; Vercel project created after inspecting the account. |
| 12 | Small product decisions | Anonymous, privacy-conscious visit counts: **yes**. Subtle "by HaveAnApp" credit linking to https://haveanapp.com: **yes**. No paid services. |

Reusable escape routes (5.5) were also approved explicitly.

### 2026-11-29: art direction

| Decision | Answer |
|---|---|
| Visual style | **Stop-motion. Approved.** Lean into the handcrafted miniature: clay-like characters, tactile materials, worn surfaces, imperfect edges, warm practical lighting, subtle environmental details. Cozy without sanitising the reality of incarceration. Norman human, not cartoonishly goofy. |
| Camera | **Approved as suggested**, as an adaptive third-person camera: close behind Norman when exploring; raised only when a confined space requires it; more intimate in conversation; wide views reserved for maps and orientation. Framing and environmental openness should gradually reinforce his journey toward freedom. |
| Brand styling | **Lower-case `offender`. Approved.** |
| Companion languages | **Sketchbook for the Book of Freedom, Block print for institutional documents**, as complementary visual languages, not competing gameplay styles. |
| Performance | Mobile browser performance is the priority, without sacrificing visual identity. Stop-motion is an aesthetic, not a reason for choppy controls or camera movement. |
| First screen and app icon | Three designs with icon options presented at `/look/`. **Awaiting the owner's pick.** No gameplay is built before it. |

These are written as rules in [`ART_DIRECTION.md`](ART_DIRECTION.md).

### 2026-11-29: first screen, icon, and the first playable slice

| Decision | Answer |
|---|---|
| First screen | **C, Booking photo. Locked.** |
| App icon | **Norman's face. Locked.** |
| From the other designs | Carry **Postcard's environmental warmth** and **Lights out's night-time atmosphere** into the playable world. |
| Companion languages | **Kept**: Sketchbook (the Book of Freedom) and Block print (institutional documents). |
| Camera | **Kept**: the three established modes (close behind, raised when confined, intimate in conversation), wide for maps only. |
| Art direction | **Approved.** Move beyond static mock-ups. |
| What to build | **A first small playable slice, centred on Norman's cell and the adjoining corridor.** Priorities: responsive third-person movement; camera behaviour and transitions; Norman's personality through movement and idle animation; the handmade stop-motion identity; a handful of meaningful environmental interactions; lighting, ambient sound and atmosphere; mobile controls and performance. |
| What not to build yet | Progression systems, NPC schedules, escape mechanics, additional environments. The owner wants to feel what it is like to inhabit the world first. "Do not mistake prototype breadth for progress. A small, exceptionally convincing playable space is the goal." |

This changes the order in the roadmap: the freedom run stays second, but nothing is built on
top of this slice until the owner has played it and answered the questions in
[`ROADMAP.md`](ROADMAP.md).

The owner restated the creative pillars and the central emotional objective; they are recorded
at the top of [`GAME_DESIGN.md`](GAME_DESIGN.md).


### 2026-11-30: first iPhone playtest, and a refinement pass

| Area | Score |
|---|---|
| Movement | 3/5 |
| Camera | 4/5 |
| Norman's personality | 4/5 |
| Environmental exploration | 4/5 |
| Night-time atmosphere | 4/5 |
| Performance | 3/5 |
| Sound | 4/5 |
| Final sentiment | "Curious about what comes next." |

| Decision | Answer |
|---|---|
| Phase 1 | **Conditionally passed** creative validation. |
| Next step | **A focused foundation refinement pass, not an expansion**: movement and performance only. |
| Preserve | Camera, personality, interactions, night atmosphere and audio (all 4/5) are not redesigned without a demonstrated technical necessity. Art direction stays locked. |
| Not in scope | New rooms, jobs, money, friendship, schedules, escape mechanics, progression, new content. |
| Targets | A stable 60 fps on capable iPhones, an even 30 fps where necessary. Targets, not verified results. |
| Diagnostics | Lightweight, opt-in, so the next phone playtest returns numbers. |

What the pass found, measured or simulated here, against what is only a hypothesis:

| Finding | Kind | What was done |
|---|---|---|
| His velocity pointed wherever the stick did, not where he faced: during a turn right round he moved up to 75° off his facing (sideways and backwards). Read as a cursor. | Measured in simulation | He walks the way he faces; turns are eased; speed is kept for small turns and given up for large ones. Velocity is now never off his facing; a turn right round takes 0.33 s instead of 0.28 s. |
| Turning on the spot rotated him like a turntable; his feet did not move. | Seen in the code | Turning drives short shuffling steps; the head leads a turn; a slight lean into turns at speed. |
| A thumb a little off the door caught the frame. Aimed within 30 cm of the frame from the front of the cell, 78% of attempts got out within 3 s. | Measured in simulation | Door assist near the open door only: 96%, and every attempt aimed within 15 cm. |
| The pixel-ratio rule could only go down on a 60 Hz screen, so one slow patch left the picture softer for the rest of the session, and Low Power Mode took it to the minimum for nothing. | Simulated | Replaced by a pacer that judges frames against the display's measured rhythm, probes back up, and falls back to an even 30 fps. |
| The shadow map was redrawn every frame though the set is still; parts the sun cannot reach were drawn into it. Shadow pass: 32 draws a frame. | Measured (draw counts) | Redrawn only when something in the sun moves; the shadow pass is 20 draws when it is drawn. |
| Lights at zero (the lamp when off, the fill at night) were still paid for by every pixel. | Measured (relative, software renderer) | Taken out of the scene; their shader variants are compiled at start. |
| Rendering went on at full cost behind a document or the pause menu. | Seen in the code | Not drawn while they are open. |
| Four Web Audio automation events every frame. | Hypothesis (cost in Safari) | Sent only when a level actually changes. |
| JavaScript per frame was about 1.4 ms and allocation under 10 KB/s. | Measured | Not the problem; left alone. |
| PCF soft shadows against plain PCF made no measurable difference. | Measured (relative) | Left alone: the softness is part of the look. |
| The CSS film grain uses `mix-blend-mode: overlay` over the canvas, which may cost Safari a full-screen blend every frame. | Hypothesis | Not changed (it is part of the look). `?perf&lens=0` lets the next phone test measure it. |
| The camera could flip between shots if he dithers in the doorway. | Hypothesis | Not changed: the camera scored 4/5 and the door assist keeps him moving through. |

### 2026-11-30: second iPhone playtest, and the corridor camera

| Area | Score |
|---|---|
| Movement naturalness | 4/5 |
| Turning | 5/5 |
| Responsiveness | 5/5 |
| Doorways | 4/5 |
| Performance | 4/5 (iPhone 17, Low Power Mode, `?perf` over 12 s: 59.3 fps, p50 17 ms, p95 18 ms, 1.5% late, no long frames, JS 1.3 ms, ratio 2) |
| Visual consistency | 4/5 |

| Decision | Answer |
|---|---|
| Locomotion refinement | **Accepted. Preserve it.** |
| New complaint | The automatic camera pivot in the corridor can feel a little weird. |
| Scope | **A surgical refinement of that pivot only.** No overhaul of the camera, movement, art direction or rendering; no speculative performance work. Sustained performance stays unverified. |

Why it felt weird, measured in a new test (`tests/camera.test.ts`) that walks him east, turns him
back west and watches the camera:

| During the swing | Before | After |
|---|---|---|
| Closest the camera came to his head | 0.26–0.35 m: it went **through** him | 1.0–1.05 m |
| Steepest look downward | 77–80°: a dive at the floor as it passed over him | 14–18° |
| Furthest his head got from the middle of the frame | 75–86°: he left the frame | 15–16° |
| Fastest the view turned | about 10,000°/s: a snap as it crossed him | about 200°/s |

The cause: a change of side was a straight-line blend of the camera's position, and of the point
it looked at, from one end of the corridor to the other. Both lines run through Norman, so
halfway the camera was inside his head looking straight down, and the view flipped 180° in a
frame.

What changed, in `world/camera.ts` only:

- The swing is an orbit round him (1.6 s, eased), on whichever side of him the corridor is
  wider, with the arc shrunk evenly to fit between the walls. Halfway round it rises a touch,
  widens a little and looks at him rather than at the far wall, so he stays whole in the frame.
- If he turns back again mid-swing, it returns along the same arc.
- If the side is decided while the camera is still arriving from another shot (leaving the
  cell), it is folded into that one move instead of starting a second.
- Unchanged: the framing either side at rest, when a swing starts (after 0.55 s of committed
  walking the other way), and every other shot.

### 2026-12-24: a prison break game

The owner: "Turn this into a legit prison break game. Change anything you want. Make it incredible,
impressive, and addictive."

| Decision | Answer |
|---|---|
| Genre | **From cozy life sim to stealth roguelite.** Ten-room nights, tricks between rooms, permanent upgrades, a daily. `GAME_DESIGN.md` is rewritten. |
| Rules lifted | Nobody is chased; nothing inside is timed; no failure; never from above. All four stood in the way of a prison break. |
| Rules kept | Nothing owned is taken away. Escaping is fiction. Deadpan. Nobody is hurt. The institution is the joke, not the people. |
| Camera | Raised over the room, because fairness needs the player to see the light. Close at the moment of capture. |
| The look | **Kept**: stop-motion, Norman, the booking photograph, block print and sketchbook. |
| Kept from the playtests | He walks the way he faces, his feet and head lead a turn, gaps help him through, and the frame pacer with `?perf`. All were accepted on a phone and are carried over. |
| First Morning | Cell 14 is the place between nights. Walking about in it, and the corridor scene, are retired. |

## 8. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **The freedom run is not fun.** If activities are menus with progress bars, the signature mechanic is dead. | Medium | Fatal | Build it second. Every activity is a small tactile interaction from a handful of shared archetypes, and a human plays it on a phone before anything is stacked on top. |
| **The art lands as "generic low-poly".** There is no human artist; assets are authored in code and Blender. Characters and animation are the hardest part to do well this way. | High | High | Choose a style that is *designed* around the constraint: chunky proportions, a strict palette, baked soft shading, faces as expressive decals, animation that is procedural and exaggerated. Prove it on one room and one character in Phase 1 and do not proceed until it is approved. |
| **Scope.** The brief's slice list is eighteen systems. | High | High | Hard content caps in the slice spec. Deferrals in 5.8. Each phase ships something playable and is judged before the next begins. |
| **iPhone Safari.** WebGL memory ceilings, audio that will not start without a tap, viewport and safe-area quirks, 30 fps in Low Power Mode. | Medium | High | Budgets set now (see architecture). One shadow-casting light at most, pixel ratio capped, instanced props, compressed audio. I cannot run a physical iPhone: every phase names what you need to check on yours. |
| **Lost saves on iOS.** Safari can clear a site's on-device storage after seven days without a visit unless the game is added to the Home Screen. | Medium | High for a "persistent home" game | Request persistent storage, offer Add to Home Screen at a natural moment, provide export and import of a save code, keep a rolling backup. Cloud saves are a later, optional step. |
| **Fun cannot be verified by automation.** Tests and evaluator scores measure function and polish, not delight. | Certain | Medium | Each phase ends with specific playtest questions for a person. I will not describe the game as fun on the strength of passing checks. |
| **Tone.** A cozy prison can read as making light of incarceration. | Low to medium | High | The institution is fictional and gently absurd, the people in it are written with dignity, guards are people, and nothing real (violence, abuse, despair) is a joke. Stated as rules in `/CLAUDE.md`. |
| **The title.** "Offender" on its own is strongly associated with sex-offender registries in search results and store listings. The brief already asks for naming verification before release. | Medium | Medium, later | Not blocking for a working title. Raise again before any public launch, alongside trademark checks. The tagline does a lot of work here; the title should rarely appear without it. |
| **Hollow systems.** An economy, relationships and an underground each built thinly would feel like a feature list. | Medium | High | Fewer things, each connected to at least two others. Principle 12 is applied as a gate: a system that does not feed the loop is not in the slice. |

## 9. Minimum systems to prove the loop

Fourteen, in dependency order. Anything not on this list is not in the slice.

1. Character movement, diorama camera, touch and keyboard input
2. Interaction (walk up, prompt, act) and a dialogue box
3. Persistent state with versioned saves
4. Day blocks and NPC placement by block
5. One job (earning) and one shop (spending)
6. Friendship per person, with wishes
7. The cell: spots and things to put in them
8. One hidden space and the way into it
9. One dig site
10. The plan board: route, cover, extras
11. The freedom run: one destination, a clock, activities
12. Recapture vignette and the run summary
13. The Book of Freedom and the File
14. Audio states for day, night, freedom and recapture
