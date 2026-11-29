# OFFENDER: Vertical Slice

What the first complete version contains, and how we will know it is done.

**Status:** proposed in Phase 0, pending approval.

---

## 1. The claim the slice has to prove

> Leaving and coming home each make the other better.

A player should finish their first loop and want two things at once: to go out again, and to
see what is different at home. If only one of those is true, the slice has failed regardless
of how many features it has.

## 2. Contents

Hard caps. More than this is out of scope for the slice; less is a gap.

| Area | In the slice |
|---|---|
| Visible prison | C Block (six cells on one tier), the yard, the laundry, the commissary window |
| People | Five inmates and one officer, each with a place and lines for every block, a friendship track, likes, trades, and at least one wish. Two have a hidden identity. |
| Time | Four blocks a day, advanced by the player |
| Work | One: the laundry shift |
| Economy | One currency; one shop; person-to-person trades; goods from outside worth more inside |
| The cell | At least ten spots and fourteen things to put in them |
| Hidden prison | The Undercroft: one room, the market, the social hour, the garden, three visible stages of restoration |
| Discovery | One dig site, three nights of work, five buried finds |
| Escape | One route (the culvert), two sources of cover, three optional extras, the board |
| Outside | One destination (Main Street and the pond), nine activities, two day variants |
| Recapture | One vignette per activity, the summary card |
| Records | The Book of Freedom, the File, the sentence counter, a newspaper per return |
| Opening | A short "exhibits" sequence that can be skipped |
| Audio | Music states for day, night, escape, freedom and recapture; ambience for each of the three worlds; interface and interaction sounds |
| System | Title screen, pause, settings, autosave, save export and import, Add to Home Screen support |

Explicitly not in the slice: skills, crafting, photographs, more jobs, more rooms, more
routes, more destinations, weather and seasons, gamepad, cloud saves, voice acting.

## 3. Acceptance criteria

Each criterion names how it is measured. "Test" means an automated test in the repository.
"Playthrough" means a scripted Playwright run of the real build. "Person" means it can only
be confirmed by a human playing on a real device, and is reported as unverified until one
has.

### The loop

| # | Criterion | Measured by |
|---|---|---|
| L1 | From a new save, the complete loop (live, discover, prepare, escape, experience, return, grow) can be finished using only what the game itself tells the player. | Playthrough, both viewports |
| L2 | A first-time player reaches their first afternoon out within 25 minutes. | Person |
| L3 | A second loop can be started and finished in under 10 minutes. | Playthrough |
| L4 | The second afternoon offers something the first did not (a wish to carry, a market day, a new extra). | Test over content; Playthrough |
| L5 | No sequence of actions leaves the player unable to progress. Every requirement for a trip has a source that cannot be exhausted. | Test |

### Nothing is lost

| # | Criterion | Measured by |
|---|---|---|
| P1 | After recapture, cash carried home, belongings, cell layout, friendships, discoveries and records are all equal to or greater than before the trip. | Test (invariant over randomised trips) |
| P2 | Closing the tab at any moment, including mid-afternoon and mid-dig, and reopening resumes the same state. | Playthrough (kill and reload at ten points) |
| P3 | A save from every earlier schema version loads correctly in the current build. | Test (fixtures) |
| P4 | A corrupted save falls back to the backup and tells the player; an invalid imported code is rejected with a message and changes nothing. | Test |

### The afternoon

| # | Criterion | Measured by |
|---|---|---|
| F1 | No single afternoon, even with every extra, can fit all activities: their total time plus the shortest walk between them exceeds the longest possible clock by at least 30%. | Test over content |
| F2 | There are at least three distinct sensible afternoons (many small things, one big thing, a wish plus what fits). | Test over content |
| F3 | Nothing outside can end the afternoon early, take anything away, or threaten the character. | Test; review |
| F4 | Every activity has its own interaction, its own souvenir and its own recapture reading. | Test over content |
| F5 | The afternoon is enjoyable to play twice in a row. | Person |

### Home

| # | Criterion | Measured by |
|---|---|---|
| H1 | Every souvenir can be seen in the cell after it is placed, from the normal camera. | Playthrough with screenshots |
| H2 | A cell after three loops is visibly different from a new one at a glance. | Screenshots compared; Person |
| H3 | Delivering a wish produces a conversation that exists nowhere else, and a lasting change (a story, a place, a favour). | Test over content; Playthrough |
| H4 | The Undercroft shows three distinct stages of restoration. | Playthrough with screenshots |

### Feel and controls

| # | Criterion | Measured by |
|---|---|---|
| C1 | The whole game is playable with one thumb in portrait at 390 x 664. | Playthrough (touch events only) |
| C2 | The whole game is playable with keyboard alone on desktop. | Playthrough |
| C3 | Every touch target is at least 44 x 44 pt and clear of the notch and home indicator. | PIXELCRAFT audit |
| C4 | Movement starts within 100 ms of input and the character cannot get stuck on geometry. | Test (collision); Playthrough (walk every scene's perimeter) |
| C5 | The camera never shows the inside of a wall, loses the character, or needs correcting by the player. | Playthrough with screenshots; Person |
| C6 | Movement and camera feel comfortable on an iPhone. | Person |

### Performance

| # | Criterion | Measured by |
|---|---|---|
| R1 | Every scene is within the budgets in `ARCHITECTURE.md` (draw calls, triangles, textures, transfer size). | Measured in the build and reported per scene |
| R2 | First load to an interactive title screen transfers 2.5 MB or less. | Measured |
| R3 | No page errors, console errors or failed requests on phone, tablet and desktop sizes. | Playthrough |
| R4 | Holds 30 fps or better in headless Chromium's software renderer (a relative floor). | TestCraft perf |
| R5 | Runs smoothly on an iPhone 13 or newer in Safari, including after ten minutes of play. | Person |

### Quality

| # | Criterion | Measured by |
|---|---|---|
| Q1 | PLAYCRAFT overall 55 or higher with the game actually played. | PLAYCRAFT |
| Q2 | PIXELCRAFT overall 80 or higher at iPhone and desktop sizes. | PIXELCRAFT |
| Q3 | Text contrast meets WCAG AA; reduced motion is respected; no information is carried by sound alone; all interface text can be read at arm's length on a phone. | PIXELCRAFT (axe); review |
| Q4 | Audio starts only after a tap, can be muted, and each of the five music states is distinct. | Playthrough; Person (by ear) |
| Q5 | Every line of writing has been read against the tone rules in `/CLAUDE.md`. | Review |
| Q6 | The three worlds look like one game, and none of them looks like an asset pack. | Creative review of captures; Person |

### Deployment

| # | Criterion | Measured by |
|---|---|---|
| D1 | The live URL serves the exact commit on `main`. | Live verification against the deployed build |
| D2 | The game can be added to an iPhone Home Screen and opens full screen with its own icon. | Icon and manifest check; Person |

## 4. Questions only a playtest can answer

Asked of the creative owner at the end of the phases that make them answerable.

1. In the last thirty seconds of an afternoon, did you feel "one more thing" or "I am done"?
2. When you got back, what did you do first? Was there something you wanted to do first?
3. Did you choose your second afternoon differently from your first? Why?
4. Did any person inside become someone you wanted to do something for?
5. Was there a moment you felt clever?
6. Did anything feel like a chore?
7. Did the joke about what the authorities thought land more than once?
