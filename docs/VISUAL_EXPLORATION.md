# offender: Visual Exploration

Phase 0.5. Eight looks and four camera distances, presented to the owner at `/look/`
(now kept at `/look/styles/`). **Status: decided on 2026-11-29.** The owner chose
**Stop-motion** with the camera as suggested, and gave Sketchbook and Block print jobs as
companion languages. The rules are in [`ART_DIRECTION.md`](ART_DIRECTION.md). The
recommendation below was Riso; it is kept as written at the time.

This document is the record of what was considered. The working reference is
`docs/ART_DIRECTION.md`.

## What was made

One scene, built once: Norman's cell (C-14) at early evening, low sun through the window,
his plant on the sill, slippers by the bed, the board over the desk, Walt reading across the
corridor, Officer Doyle on his round. It is rendered by the engine the game will ship on
(three.js), each time through a different treatment and from a different distance. The rig is
in `tools/look-study/`.

Frames are an iPhone browser viewport (390 x 664 pt, portrait) because that is where the game
has to read first.

## The eight looks

| # | Look | Idea | Camera used | Strength | Risk |
|---|---|---|---|---|---|
| 1 | **Riso** | Three spot inks on paper, like a zine printed inside | Raised, front of cell cut away | Warm and unmistakable; the three worlds become three ink sets of one press; cheap to draw | Halftone can shimmer in motion; needs strict ink rules |
| 2 | **Poster** | Flat mid-century shapes, one hard evening shadow | Square-on, as a stage | Calmest, most legible, very light | Flat can become bland; every prop must be designed as a shape |
| 3 | **Stop-motion** | Clay and felt, warm lamp, shallow focus | Third person, close behind | Strongest sense of being in the room | Heaviest on a phone; hardest to do well without a sculptor; closest to other cozy 3D games |
| 4 | **Sketchbook** | Pencil and watercolour in Norman's own hand, with margin notes | Eye level | Most personal; gives his voice a place | Pale pictures lose contrast outdoors; hand-drawn line is hard to hold steady in motion |
| 5 | **Block print** | Carved ink and one warm colour | From the corridor, through the bars | The brand's joke (serious first); unlike anything else on a phone | Dense and dark; tiring over long sessions |
| 6 | **The funnies** | Brush outlines and Ben-Day dots, with captions | Close on his face | Character charm, instant readability | Busy in crowded scenes; reads younger and louder than the brief |
| 7 | **Crunchy** | Low-resolution cel-shaded 3D | Follow camera, behind and above | Lightest of all; forgiving | A familiar indie look; small details are lost |
| 8 | **Doll's house** | Clean cutaway of the whole block | Far above | Shows the community at once | Reads as managing a prison, which the owner asked to avoid; included as the far end of the range |

## Recommendation (not a decision)

**Riso for the world**, because it is warm and distinctive at the same time, suits a phone,
and gives a direct answer to the brief's "three expressions of the same artistic universe":
one press, three ink sets (teal and cream for the visible prison, amber and brown for the
Undercroft, every bright ink for the town).

Two other looks suggest jobs rather than worlds: **Sketchbook** for the Book of Freedom (the
journal in Norman's hand) and **Block print** for the institution's voice (title screen,
newspaper, the File). Stop-motion is the alternative if the lived-in room matters above all.

The "surprise me" option is Block print.

## The four camera distances

Rendered in one plain style so the camera can be judged alone.

| | Camera | What it is for |
|---|---|---|
| A | With him: eye level, arm's length | Conversations. All character, little room. |
| B | Behind him: close third person | Being him. Needs the wall behind the camera to vanish in small rooms. |
| C | Above the door: raised, looking in | The whole room and still his face. One-thumb play. |
| D | The whole block: far above | A map. Not a place to live. |

Suggestion: B wherever there is room (corridor, yard, town), easing up to C inside small
rooms, moving in to A for conversations, and D only as a map. This honours the owner's
condition that the player inhabits a character rather than manages a miniature.

## What these studies are not

They were made quickly, with one simple character model and no hand-made textures. They show
what each direction *is* and that the engine can do it; they are not the finished quality of
any of them. Frame rate was not measured: they were rendered in software.

## What happens next

1. ~~The owner picks one look and a camera approach.~~ Done: Stop-motion, camera as suggested.
2. ~~Three designs of the real first screen in that look, each with a frame of play and app icon
   options.~~ Presented at `/look/`: **Booking photo**, **Postcard** and **Lights out**, with two
   icon options each, plus the Book of Freedom in Sketchbook and the File in Block print.
3. The owner picks a design and an icon together. Only then does Phase 1 begin.
