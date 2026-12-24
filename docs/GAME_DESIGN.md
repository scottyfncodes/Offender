# offender: Game Design

*Wrong guy. Right attitude.* The living design. Change it in the same pull request as the game.

The first design (a cozy prison life sim) is in this file's history before 2026-12-24. The owner
asked for "a legit prison break game"; the decision log in `ASSESSMENT.md` records the change.

## 1. The game in one paragraph

Every night Norman tries to walk out of Mossgate in his slippers. A night is ten rooms: sneak
through each one without standing in anybody's light, pick up a trick between rooms, and get over
the last wall. If he is caught he is back in cell 14 with his noodles, a slightly longer sentence
and a front page, and there is one obvious button: one more night.

## 2. Rules that do not bend

1. **If he is lit, he is seen.** The torchlight drawn on the floor is the guard's sight, from the
   same rays. Nothing sees him that the player cannot see seeing him.
2. **Every room can be crossed unseen.** A solver proves it, both ways round and at top security.
3. **One more night is one tap.** Caught to running again in a few seconds.
4. **A night is lost; nothing else is.** Noodles, upgrades, postcards and records always stay.
5. **Nobody is hurt.** Guards are politely disappointed. Dogs are fine. Escaping is fiction.
6. **Short.** A room is 10 to 40 seconds, a whole night 5 to 8 minutes.

## 3. Hands

| | Touch | Keys |
|---|---|---|
| Sneak (silent) | drag anywhere, left thumb | WASD, arrows |
| Run (loud, uses breath) | hold RUN | Shift |
| Throw marbles | hold to aim, let go | Space |
| Do the thing (pinch, hide, dig, crawl, fuse, winch) | the yellow button when it appears | E |

## 4. A room

- **Guards** walk a route with a torch. In the light a "?" fills; full, it is a chase. Break the
  line of sight and he goes to look, shrugs, and goes back. A desk officer looks up now and then.
- **Cameras** sweep, **searchlights** travel; both call the nearest guard. **Dogs** wake to noise.
- **Noise** is a ring. Running makes one; so do loose tiles, marbles and digging. It carries through
  walls and brings the nearest guard to look, which is as useful as it is dangerous.
- **Cover**: crates and walls block light; bars do not. Sheets and long grass hide him unless he runs.
  Lockers hide him completely, unless he was seen getting in.
- **Marbles** make a noise where they land, and put down whoever comes to look.
- **Ways through**: some rooms are open; some need a key (on the floor or on a guard's belt); the last
  needs the gate winch, which everybody hears, then a wait.
- **Excuses** are his lives, two a night. Caught with one, he says it, the guard thinks about it, and
  he has three seconds. Caught without one, the night is over.

## 5. A night

Ten rooms from five wings, two each: C Block, Laundry, Works, Yard, Gate. Chosen and mirrored by the
night's seed. The first room ever is always the landing; the last is always the last wall.

Between rooms he picks **one of three tricks** (18 of them, three rarities, many stack): bed socks,
butterfingers, a laundry basket, a lanyard that says GRAHAM. They last the night.

**Pay** is in noodles: what he picked up, a bonus for a **clean** room (never spotted) that grows
with the streak, a little for being brisk, and five for leaving nothing on the floor.

**Tonight** is a daily night: one seed for everybody, with a result to send to a friend.

## 6. Between nights

Cell 14, as it was: the lamp, the plant, the mug. From it: break out, **Walt** (eight things for
good, for noodles), **Tonight**, and the **Book** (postcards, one per escape, nine of them).

## 7. Getting out, and after

The pond. A bench, a cinnamon bun, ducks. Doyle finds him and gives him five more minutes. Then
home, a postcard, and **security goes up** (to 8): guards are quicker and see further. Lower levels
can always be chosen again.

## 8. The joke

The papers. Norman's double, Nightingale, is a master criminal; every failure in slippers is written
up as his work, with the photograph taken at the moment of arrest. Sentence: 412 years and rising.

Deadpan. Short lines, plain words. The target is the institution, never the people in it. Never:
violence as humour, sexual assault jokes, stereotypes.

## 9. Where the difficulty stands

Measured with two bots that ignore guards entirely, 20 crossings of each room: walking or sprinting
straight for the exit costs about 0.7 excuses a room, so a careless night ends around room three or
four. Sprinting is no better than walking. How it feels to a person is not yet known.
