# offender: Game Design

The living design. It describes the game as currently intended, at the size of the vertical
slice, with notes on where each system grows. The original brief is
[`MASTER_PROMPT.md`](MASTER_PROMPT.md); the reasoning behind the choices here is in
[`ASSESSMENT.md`](ASSESSMENT.md).

**Status:** approved with refinements on 2026-11-29 (decision log in `ASSESSMENT.md`, section
7). The art direction is locked (see `ART_DIRECTION.md`). **What is built so far is only the first
playable slice** (the cell, the corridor, thirteen things to do, three times of day); see
`ROADMAP.md`. Everything else in this document is design, not software. Names of people and places are
placeholders; the working title is **offender**, in lower case.

---

## 1. The game in one paragraph

Norman Pell is in prison for crimes committed by a man who looks exactly like him. He does
not mind as much as he should. He has a cell he is slowly making nice, a job in the laundry,
and friends. Now and then, with their help and some digging, he slips out for an afternoon in
the town below to have a cinnamon roll, feed the ducks and pick something up for a friend.
At sunset he is arrested for something that looked much worse than it was, and he goes home
with a souvenir and a slightly longer sentence.

## 2. Pillars

### What the game is made of (the owner's four)

| Pillar | What it gives the game |
|---|---|
| *The Shawshank Redemption* | Humanity, friendship, institutional familiarity, and finding meaning within confinement. |
| *Prison Break* | Ingenuity, secrets, discovery, and the satisfaction of preparation. |
| Cozy life simulation | Routine, relationships, personalization and belonging. |
| Timed freedom runs | Exploration, excitement and temporary freedom. |

**The central emotional objective: players genuinely look forward to both leaving prison and
returning to it.** Every design decision is tested against that sentence.

### How the design honours them

1. **Home is inside.** The cell, the block and the people in it are what the player owns and
   returns to. Nothing is ever taken away.
2. **Out for something, back with something.** A trip can have a reason, and every return
   changes the prison a little. The reason is the player's to choose: a friend's wish, a
   secret to chase, a thing he has always wanted to try, or nothing but the afternoon.
3. **One clock.** Time presses only during an afternoon out. Inside, the player sets the
   pace.
4. **The world was always bigger.** Familiar places gain meaning. The map grows inward and
   downward before it grows outward.
5. **Deadpan.** The world is sincere. The situation is absurd. Nobody winks.

## 3. The loop

```
        LIVE                DISCOVER              PREPARE
   morning: work        night: the hidden      the board in the cell:
   afternoon: yard      prison, the dig        route + cover + extras
   evening: the block        |                      |
        ^                    v                      v
        |               (new places,           ESCAPE (a short,
        |                new sides of           quiet sequence)
        |                people)                    |
      GROW                                          v
   souvenirs in the cell     RETURN            EXPERIENCE
   wishes granted      <--  recapture,    <--  one afternoon,
   the File thickens        the summary        one town, one clock
   new rumours
```

A full turn of the loop takes about three in-game days and one afternoon out: roughly
fifteen to twenty minutes once the player knows the game.

## 4. Camera

Decided (2026-11-29). An adaptive third-person camera that stays with Norman: close behind
him while exploring, raised only when a confined space requires it, more intimate in
conversation, and wide only for maps and orientation. The player inhabits him and never
manages a miniature prison. Framing and openness widen as his world does, so the picture
itself carries his journey toward freedom. Rules in
[`ART_DIRECTION.md`](ART_DIRECTION.md), section 6.

### Moving him

Refined 2026-11-30, after the first iPhone playtest (movement 3/5). He is moved like a person,
not steered like a cursor: he walks the way he is facing, so he never slides sideways or
backwards; a small change of direction is taken in his stride, a corner slows him, and a turn
right round is a quick pivot on the spot with a few shuffling steps, his head turning first.
Starting and stopping stay quick, and his top speed stays an unhurried slippered stroll. A
doorway he is heading for takes care of itself: a thumb a little off the line is eased through
the gap instead of catching the frame. The numbers are in [`ARCHITECTURE.md`](ARCHITECTURE.md),
section 6.

## 5. Time

### Inside: blocks

| Block | Where life is | What the player can do |
|---|---|---|
| Morning | The laundry | Work a shift, talk to whoever works beside you |
| Afternoon | The yard | Talk, trade, tend the garden bed, visit the commissary window |
| Evening | The cell block | Visit cells, arrange your own, read the board, plan |
| Night | Lights out | Sleep (next day) or slip out to the hidden prison |

A block ends when the player ends it. Every person is in one place per block with one thing
on their mind, defined in a table. Per-day limits keep a block from becoming a to-do list:
one shift, one proper conversation per person per block, a fixed number of dig strikes.

### Outside: the afternoon

An afternoon is a real-time clock, about four minutes at the start, shown as the sun crossing
the sky. It never pauses for walking. It does pause for menus the player did not choose to
open (a first-time tutorial card, the system pause).

## 6. Inside: the visible prison

**Mossgate Correctional, C Block.** One tier of six cells, the yard, the laundry, the
commissary window. Small enough to know by heart within ten minutes.

### People (slice cast: five inmates, one officer)

All placeholder names and details. What is fixed is the *shape* of each role.

| Person | By day | Underneath | Wishes for |
|---|---|---|---|
| **Walt** | The old-timer on the yard bench. Has seen four wardens. | Keeper of the block's memory. Knows where the 1974 dig went. | Someone to feed the ducks at the pond. |
| **Bobbin** | Runs the laundry floor with total authority. | Runs the Undercroft market: things from outside, at a price. | A particular paperback from the bookshop. |
| **Moss** | Tends the yard's one garden bed. Quiet. | Grows a garden under the laundry by lantern light. | A cutting from a real plant shop. |
| **Teaspoon** | Kitchen worker. Counts everything. | Hosts the Undercroft's social hour. | To know how the new film ends. |
| **Clement** | New, anxious, in the cell next door. | Nothing yet. He is who the player used to be. | A cinnamon roll. He will not say why. |
| **Officer Doyle** | Night rounds on C Block. Does the crossword. Fair. | Knows more than the paperwork says and has decided not to. | Nothing he would admit to. |

Each person has: a place and line set per block, a friendship level (stranger, familiar,
friend, close), things they like to receive, things they will trade, one or two wishes, and
one thing they reveal at "friend".

### Earning and spending

- **The shift.** A short, rhythmic folding and sorting game in the laundry. Pays by quality.
  Getting good at it is the only "skill" in the slice.
- **The commissary window.** Basics for the cell and small gifts.
- **Trading.** People want specific things and overpay for them. Knowing who wants what is
  the economy's whole skill. Things from outside are rare inside and worth the most.
- **One currency.** Cash. It is earned inside and it is also the pocket money for an
  afternoon out, so a good week in the laundry is a better afternoon in town.

Later growth: more jobs, and with them natural specialisms (the coffee man, the plant man,
the book man). No activity is ever mandatory.

### The cell

Sparse at the start: bed, toilet, shelf, a bare bulb. It has **spots**, and the player
chooses what goes in each: three wall spaces, the shelf (three places), the window sill, the
floor by the bed, the bedding, the desk. Things come from the commissary, from friends, from
the dig and above all from outside.

The cell also holds the three objects the player uses most: the **board** (planning), the
**Book of Freedom** (on the shelf) and the **newspaper** (under the door after each return).

## 7. Inside: the hidden prison

**The Undercroft.** Beneath the laundry, reached through a drain cover behind the third
dryer that Bobbin has been standing in front of for eleven years. One lantern-lit room where
the block's real life happens at night: Bobbin's market on a blanket, Teaspoon's social hour,
Moss's plants under a salvaged skylight. It starts shabby. The player's finds and money
visibly restore it.

### Digging

Off the Undercroft is the unfinished **1974 project**: a tunnel someone started and stopped.
The player works its face up close. The face is a layered grid: packed earth, clay, stone
that needs a better tool. Buried in it are things the last diggers left: a spoon worn to a
point, a tin of letters, a chess piece. Each night allows a fixed number of quiet strikes
(Officer Doyle's round sets the limit; a better tool gets more out of each strike). Three
nights of work breaks through to a storm culvert, which is the first **route**.

Rules that keep this from becoming a grind: every site is finite and hand-authored, every
site ends in a discovery, nothing dug up is a crafting resource, and progress is never lost.

## 8. Preparing

The board in the cell shows what the player knows as cards and string: routes, covers,
rumours, wishes, what is on in town.

A trip needs:

- **A route.** In the slice, the culvert. Found once, kept forever.
- **A cover.** Someone to answer for you at the count. Walt will do it as a friend. Teaspoon
  will do it for a price. Later, other ways.
- **A wish, optional.** Carrying one is a choice, never a requirement. Plenty of afternoons
  are just afternoons.
- **Extras, optional, each making the afternoon better.** A civilian jacket (a longer clock:
  he blends in). Pocket money (more he can do). A tip from someone who knows what is on in
  town today (starts a special event).

Requirements can be gathered in any order and most have two sources. After a return, the
route is watched for a day or two.

## 9. Outside: the freedom run

**Lower Mossgate: Main Street and the pond.** One street, one small park. Brighter, wider,
louder, and the camera pulls back to show it.

### Activities (slice set)

| Activity | Takes | Costs | Kind |
|---|---|---|---|
| Sit on a bench | Short | Free | Hold to savour; the clock slows a little while he sits |
| Pet a dog | Short | Free | Follow the dog's lead |
| Coffee | Short | $ | Hold to savour |
| Cinnamon roll at the bakery | Short | $ | Choose, then savour |
| Feed the ducks | Medium | $ (bread) | Toss with a flick |
| Browse the bookshop | Medium | $ if he buys | Find the right spine |
| Buy a houseplant | Medium | $$ | Choose one to carry home |
| Cheeseburger at the diner | Long | $$ | A sit-down, three beats |
| The matinee | Very long | $$ | Most of an afternoon, and worth it |

A single afternoon cannot fit more than about half of this. That is the design: the player
leaves wanting to come back.

**An afternoon is not an errand.** At most one wish can be carried, and carrying one never
takes more than a part of the clock. The town also holds things nobody asked for: small
secrets (a shortcut, a shop that is only open on market day, a bench with a view), things to
find by wandering, and pleasures that are simply his. A run spent entirely on himself is as
valid, and as well rewarded in the Book, as one spent on a friend.

Each activity is a small tactile interaction of five to twenty seconds, built from a handful
of shared kinds (savour, flick, follow, choose) so the set can grow cheaply. The first time
he does anything he keeps a **souvenir**. Some activities fulfil a **wish**.

Variation in the slice: an ordinary day and a market day (a stall, a busker, a different
crowd). Later: weather, evenings, seasons, more destinations.

### Recapture

The sun sets. Two officers arrive without hurry. The game shows what he was doing and then
what it looked like: the last notable thing he did, re-captioned by the authorities. He is
polite about it. He asks if he can finish his coffee.

### The summary

A card that celebrates the afternoon: time free, things done, firsts, wishes carried home,
souvenirs, what the File now says, the new sentence. It ends:

> **BACK IN THE SLAMMER!**
> What a lovely afternoon.

## 10. Returning

He wakes in his cell with everything he had. There is a newspaper under the door: The
Nightingale struck again yesterday, in another city, during the exact hours Norman was at the
pond. Nobody finds this persuasive. New souvenirs wait to be placed. Friends ask how it was;
wishes are delivered in person, and those conversations are where the game is allowed to be
sincere.

## 11. Records

- **The Book of Freedom.** A scrapbook: afternoons out, time free in total, longest
  afternoon, places, things done (first times marked), souvenirs. Things not yet done are
  blank spaces with a hint of shape. No percentage on the cover.
- **The File.** The same afternoons as the authorities understood them. Drives notoriety,
  which changes how inmates greet him, what the market will sell him and who will cover for
  him. Feeds the sentence counter, which only goes up.

## 12. What is never in this game

- A fail state, a game over, or a loss of money, things or friendship as punishment.
- Violence, threat or pursuit as a mechanic. Nobody runs. Nobody is chased.
- A timer inside the walls.
- Realistic security, tools or escape technique. Everything about getting out is fiction.
- Jokes at the expense of real incarceration, or characters reduced to prison stereotypes.

## 13. Writing

Short lines. Plain words. People say less than they mean. Norman is polite, literal and
pleased by small things; he never does a bit. The institution speaks in forms and notices.
The joke is always on absurd institutional bureaucracy (its forms, its conclusions, its
arithmetic), never on the suffering of the people it holds.
Comedy comes from the gap between what happened and what was written down about it. One
sincere moment is worth more than three jokes, and should not be followed by one.
