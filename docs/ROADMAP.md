# offender: Roadmap

**Current phase: 1 (First Morning), refined twice. The second iPhone playtest accepted the
movement refinement; a surgical fix to the corridor camera's swing followed. Waiting for the
next playtest (questions at the end of Phase 1) before anything is built on top.**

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

## Phase 1: First Morning (built)

*Risk addressed: does it feel right to inhabit this place, on an iPhone?*

One small place, made to be convincing before anything is made to be big.

**What is in it**

- The title: the approved booking photograph. Begin takes the picture.
- Norman's cell and the corridor of C Block, in the stop-motion look, at three times of day
  (Postcard's morning, a warm evening, Lights out's night).
- Third-person movement: a stick under the thumb, or the keyboard. Quick to start, quicker to
  stop, an unhurried top speed, and no way to get stuck.
- The adaptive camera: raised in the cell, close behind in the corridor, over the shoulder in
  conversation, and his own view at the window, with eased changes between them.
- Norman himself: a slippered shuffle, both hands round a mug, a lean into each start and a
  settle on each stop, a head that turns to whatever is near, blinking, and a sip of tea when
  left alone.
- Thirteen things in reach: the plant, the window, the lamp, the radio, the Book of Freedom
  (Sketchbook), the Gazette (Block print), the cinnamon roll, the bed, the cell door at night,
  Officer Doyle and his crossword, Walt across the way, and the two doors at the corridor's ends.
- Time that moves only when he rests on the bed. At night the cell door is shut.
- Synthesised ambient sound: room tone, the corridor's lights, birds, the town, crickets, his
  footsteps, a small radio.
- Saving: automatic, validated, with a backup. Closing the tab loses nothing.

**What is deliberately not in it**

Money, jobs, friendship levels, wishes, schedules, the hidden prison, digging, the board,
escapes, the town, the File as a system, the opening sequence. None of it is started.

**You check** (only a person on a real phone can):

1. Did moving him feel like moving a person, or like steering a cursor?
2. Did the camera ever get in your way, or make you feel you were looking at a model instead
   of being in a room? In particular: walking out of the cell door, and turning round in the
   corridor.
3. After five minutes, could you say what kind of man Norman is, and did you like him?
4. Was there anything in the cell you went back to for no reason?
5. Did the room feel different at night, and did you want to stay in it?
6. Did it run smoothly on your iPhone, and stay smooth after ten minutes? (Frame rate has not
   been measured on a phone.)
7. Did the sound add to the place, or would you turn it off? (It was written without being
   heard.)

**First playtest (2026-11-30):** movement 3/5, camera 4/5, Norman 4/5, exploration 4/5, night
4/5, performance 3/5, sound 4/5; "curious about what comes next." Conditionally passed.

**Refinement pass (2026-11-30):** movement and performance only; see the decision log in
[`ASSESSMENT.md`](ASSESSMENT.md). Nothing new to do or see.

**Second playtest (2026-11-30, iPhone 17, Low Power Mode):** movement 4/5, turning 5/5,
responsiveness 5/5, doorways 4/5, performance 4/5, visual consistency 4/5. `?perf` over 12 s:
59.3 fps, frame p50 17 ms, p95 18 ms, 1.5% late, no long frames, JS 1.3 ms, ratio 2, 27 draw
calls. **Locomotion accepted; preserve it.** One complaint: the automatic camera pivot in the
corridor could feel weird.

**Camera fix (2026-11-30):** when he turns back along the corridor, the camera now goes round
him instead of through him. Nothing else about the camera changed; see the decision log.

**Next playtest checks:**

1. Walk along the corridor and turn back, several times, at both ends and in the middle. Does
   the camera coming round feel natural now? Is it too slow, too fast, or does it still
   surprise you?
2. Turn back, then change your mind halfway through the swing. Does the camera follow you
   without a lurch?
3. Walk out of the cell and straight off along the corridor either way. Is it one smooth move,
   or two?
4. Sustained performance is still unmeasured: with `/?perf`, play for ten minutes, then press
   "Copy report" and paste it back (the per-minute fps row shows any slowdown as the phone
   warms). Note whether Low Power Mode was on.
5. Optional: a minute each of `/?perf&lens=0` and `/?perf` in the same spot, to see whether the
   film grain costs Safari anything.

**Earlier checks (first refinement pass), answered by the second playtest:**

1. Movement, again 1 to 5. Turn him right round, walk a slow curve, stop and start. Does he
   feel like a person who turns and walks, or still like something steered? Is anything now
   too slow?
2. Walk out of the cell door without lining up carefully, several times. Does he go through
   cleanly? Does he ever get pulled somewhere you did not mean?
3. Turn on the spot in the cell. Do the small steps read as Norman, or as fidgeting?
4. Performance, again 1 to 5, ideally on the same iPhone. With `?perf`, after ten minutes press
   "Copy report" and paste it back. Note the model, iOS version, and whether Low Power Mode
   was on.
5. One minute each of `/?perf&lens=0` and `/?perf`, standing in the same spot: does the frame
   rate differ? (This tests whether the film grain costs Safari a frame.)
6. Did the picture ever go noticeably soft or uneven? If so, when?

## Phase 2: A Lovely Afternoon

*Risk addressed: is the signature mechanic fun?*

Main Street and the pond. The afternoon clock, the nine activities, souvenirs, recapture
vignettes, the summary card, the first version of the Book of Freedom and the File.
Souvenirs can be placed in the cell. Getting out is a temporary door for now (the east door of
the corridor already says "This one goes somewhere. Not today."), clearly marked as such.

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
