# offender: Art Direction

The look of the game, as rules. Approved by the owner on 2026-11-29 except where marked
**open**. Everything visual is held to this document; if something is not covered, extend it
here before building.

**Open:** the first screen and the app icon (three options are presented at `/look/`). Once
picked, the chosen frame is saved as the target and this document gains its measured palette
and type.

---

## 1. One idea

**A stop-motion film about a man in a small room.** Everything looks made by hand on a table
top, lit with real lamps and photographed through a real lens: clay people, felt and wool,
painted card and wood, worn institutional paint.

It should feel cozy **without sanitising where he is**. The bars are iron. The paint is
chipped where shoulders have rubbed it for decades. The comfort is something people have made
inside a place that was not built for it, and the picture should always show both.

## 2. What makes it look handmade

| Thing | Rule |
|---|---|
| **People** | Clay puppets, about four heads tall. Soft bodies, rounded limbs, mitten hands. Thumbprints and slight lumps are visible up close. |
| **Faces** | Small bead eyes, a modest nose, a short mouth, thin brows. Expression comes from brows, mouth and posture, never from big eyes or a wide grin. |
| **Fabric** | Felt and wool: fully matte, slightly fuzzy at the edges against the light. |
| **Walls** | Painted in two tones with a dado line. Brush marks. Chips near the floor and at shoulder height where old plaster shows through. A floor line that is never clean. |
| **Wood, metal, concrete** | Grain, knocks and pitting, at the scale of a model. Iron has paint knocked off its edges. |
| **Edges** | Nothing has a true edge. Everything is very slightly out of square. |
| **Clutter** | Small, specific and personal: postcards taped up, a tally of days kept low where the bed hides it, a second mug. Details reward a second look and are never noise. |

Not this: faceted low-poly, glossy plastic toys, perfectly clean surfaces, anything that
looks like an asset pack.

## 3. Norman

A mild man in his forties. Side-parted hair, round wire glasses, a cardigan washed too often
over the prison shirt, slippers. He stands a little soft in the middle and holds a mug with
both hands.

He is **human, not goofy**. His smile is small. He is never drawn as a clown, and his
politeness is never the joke. Other people are built from the same puppet with different
proportions, colours, hair and one prop each.

## 4. Light

- **Warm practical light does the work**: a desk lamp, a low sun through the window, a bulb.
  One main source per scene, with a cool, dim fill.
- The institution's own light is **cool and flat** (corridor fluorescents). Home is warm;
  the building is not. The contrast is the point.
- Soft shadows, and a darkening where things touch, as on a real set.
- A real lens: shallow focus for titles and conversations, a little bloom on lamps, a gentle
  vignette, fine grain. Blacks are never fully black.

## 5. Colour

The visible prison keeps the brief's palette: faded institutional greens, cream, concrete,
muted blue, with small pockets of real colour that belong to people (a mustard cardigan, a
red rug, a terracotta pot, taped-up postcards).

The three worlds are one film with three colour scripts:

| World | Script |
|---|---|
| Visible prison | Sage and cream, cool fill, warm pools around people's things |
| Hidden prison | Earth, timber and amber lantern light; more colour, more clutter |
| Outside | The same materials in daylight: brighter, wider, more saturated, more sky |

## 6. Camera

An adaptive third-person camera that stays with him. The player inhabits Norman and never
manages a model of a prison.

1. **Close behind** him while exploring. This is the default.
2. **Raised** only when a space is too confined to stand behind him. Walls between camera
   and character cut away.
3. **Intimate** in conversation: over his shoulder, or a two-shot.
4. **Wide** only for maps and spatial orientation.

**Openness tells the story.** Framing and space widen with his journey toward freedom. The
cell is tight, with a ceiling in shot. The corridor has depth. The yard has sky. The town has
a horizon and a wider lens. A player should feel the difference between inside and out in the
picture before anything says it.

The player never has to operate the camera. Transitions between its modes are eased, never
cut, during play.

## 7. Movement and performance

**Stop-motion is how it looks, not how it moves.** Controls and camera run at the full frame
rate with no stepping or added latency. Stylised, slightly snappy poses are welcome in
secondary animation where they add charm; they never touch input or the camera.

Mobile browser performance comes first, without giving up the identity:

| Effect in the studies | In the game |
|---|---|
| Hand-made surfaces (clay, felt, paint, wear) | Kept. Computed from position; nearly free. |
| Slightly irregular edges | Kept. Done once when a model is made. |
| Soft shadows and contact darkening | Baked into the sets. At most one real-time shadow for characters. |
| Shallow focus | Title, conversations and photographs only. Never during movement on a phone. |
| Bloom, vignette, grain | One cheap pass, or off on weak devices. |

Budgets are in `ARCHITECTURE.md`. Frame rate has not yet been measured on a real iPhone; the
first build must do so before more is built on top.

## 8. Three hands

The world is stop-motion. Two other visual languages have jobs inside it, and they do not
compete with it.

| Language | Whose hand | Used for |
|---|---|---|
| **Stop-motion** | The film | The world, the people, everything played |
| **Sketchbook** (pencil and watercolour, handwriting) | Norman's | The Book of Freedom: his drawings of things he did, his notes, blank spaces for what is next |
| **Block print** (carved ink, one spot colour, slab and typewriter type) | The institution's | The File, incident reports, forms, stamps, the newspaper under the door |

Sketches and prints depict the same clay objects and people, so the three always read as one
world seen by three parties. The block print is where the bureaucratic humour lives.

## 9. Brand

The name is **offender**, in lower case wherever it appears as a name. Tagline: *Wrong guy.
Right attitude.* Secondary: *A cozy game about getting out more.* The brand may look like a
serious prison game for a moment before it reveals itself; it must never stay there.

## 10. Reference

Rendered studies and the rig that made them: `/look/` and `tools/look-study/`. The earlier
eight-look exploration is kept at `/look/styles/`.
