# offender: Roadmap

**Current phase: 0.5 (the look). The plan and the art direction (stop-motion, adaptive
camera) are approved. No game code exists. Waiting for the owner to pick a first screen and
an app icon at `/look/`.**

Each phase is one pull request into `main`, merged after verification, with a live URL to
play. Each phase ends with something a person can judge on a phone, and the next phase does
not start until that judgement is in.

The order is risk-first: the things most likely to sink the game are proven earliest.

---

## Phase 0: Foundation (this phase)

Assessment, design, architecture, slice definition, project rules. No code.

**Done.** Approved with refinements on 2026-11-29; see the decision log in
[`ASSESSMENT.md`](ASSESSMENT.md), section 7.

## Phase 0.5: The look

Before any game code. Two picks, both yours:

1. **Style and camera.** Eight renderings of the same key scene (Norman in his cell, evening
   light) in genuinely different styles, and the same scene from four camera distances.
   **Done:** Stop-motion, with the camera as suggested. See
   [`VISUAL_EXPLORATION.md`](VISUAL_EXPLORATION.md) and [`ART_DIRECTION.md`](ART_DIRECTION.md).
2. **Design.** Three designs of the real first screen in the chosen style, at phone and
   desktop sizes, each with a frame of play and app icon options.

   *Presented at `/look/`; awaiting the pick.*

**Done when:** one first screen and one icon are chosen. `docs/ART_DIRECTION.md` already holds
the approved rules; the pick adds the measured palette and type, and every later phase is held
to it.

## Phase 1: First Morning

*Risk addressed: does it look and feel right on an iPhone?*

The project scaffold, the deployment pipeline, the title screen, and one small walkable
place at final quality: Norman's cell, the C Block corridor and the yard. Character
movement, the diorama camera, touch and keyboard controls, the interaction prompt, one
conversation, saving and resuming.

**You check:** movement and camera comfort on your phone; whether the place looks like a
world you want to be in; load time.

## Phase 2: A Lovely Afternoon

*Risk addressed: is the signature mechanic fun?*

Main Street and the pond. The afternoon clock, the nine activities, souvenirs, recapture
vignettes, the summary card, the first version of the Book of Freedom and the File.
Souvenirs can be placed in the cell. Getting out is a temporary door for now, clearly marked
as such.

**You check:** playtest questions 1, 3, 6 and 7. If the afternoon is not fun here, we fix it
here, before building the game around it.

## Phase 3: Routine

*Risk addressed: is home worth coming back to?*

Day blocks. The five inmates and Officer Doyle with places and lines for every block.
Friendship, likes and trades. The laundry shift. The commissary window. Wishes, and the
conversations that deliver them. The newspaper under the door.

**You check:** playtest questions 2 and 4.

## Phase 4: Lights Out

*Risk addressed: does discovery feel like uncovering something that was always there?*

The way into the Undercroft. The market, the social hour, the garden. Hidden identities. The
1974 dig. The board, routes, cover and extras. The escape sequence. The temporary door from
Phase 2 is removed: the loop is now closed and earned.

**You check:** playtest question 5; whether the first trip out feels earned.

## Phase 5: Home

*Risk addressed: is it a finished small game or a prototype?*

The full cell: every spot and every item. Undercroft restoration stages. The opening
exhibits sequence. The complete audio pass. Onboarding. Balance of money, friendship and
clock. Settings, save export and import, Add to Home Screen. Every acceptance criterion in
[`VERTICAL_SLICE.md`](VERTICAL_SLICE.md) measured and reported.

**Done when:** the acceptance report says ready, and you have played three loops on your own
phone.

---

## After the slice

Not committed. Listed in the order I would currently argue for, to be re-argued once the
slice has been played.

1. A second destination with a different rhythm (the farmers market: many tiny things).
2. A second route, with a different shape of plan.
3. More of the hidden prison: a second chamber, a second dig, the forgotten library.
4. A second job and the first natural specialism.
5. Weather, evenings and one seasonal event.
6. The Nightingale story thread: clues that accumulate across returns.
7. Photographs.
8. Optional cloud saves.

## Working agreement

- `main` is the production branch. Vercel (team HaveAnApp, project `offender`) serves it and
  builds a preview for every pull request.
- One pull request per phase, larger phases split where a part is independently playable.
- Every pull request states what was verified and how, what was not, and what needs a human.
- A live URL with every merge.
- Scope changes are proposed in writing and recorded in the decision log before they are
  built.
