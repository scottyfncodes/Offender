# offender: Release bar

What every release is measured against. "Person" means only somebody on a real device can say.
(The bar for the earlier life-sim slice is in this file's history.)

| # | Criterion | Measured by |
|---|---|---|
| 1 | Every room can be crossed unseen, both ways round, at security 0 and 8 | `tests/rooms.test.ts` |
| 2 | The same seed and the same hands give the same night | `tests/play.test.ts` |
| 3 | Older saves load; broken saves fall back; nothing earned is lost by being caught | `tests/play.test.ts` |
| 4 | Title to playing in one tap; caught to playing again in one | `e2e/night.mjs` |
| 5 | A whole night, a reload in the middle and the ending, by touch and by keys, no errors | `e2e/night.mjs` |
| 6 | At most 120 draw calls and 150k triangles in any room | `e2e/night.mjs`, `__game.calls` |
| 7 | Targets 44 pt or more, clear of the notch; reduced motion respected | review |
| 8 | Smooth on an iPhone 13 or newer after ten minutes | Person |
| 9 | Being seen always feels fair | Person |
| 10 | One more night | Person |
