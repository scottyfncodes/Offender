// Two other hands. What the institution keeps is printed; what Norman keeps is in pencil.
import type { GameState } from '../core/state';

export function gazette(s: GameState): string {
  return `<article class="gazette">
    <div class="name"><span>The Mossgate Gazette</span><span>No. ${4000 + s.day} · 2p</span></div>
    <h2>Nightingale strikes again, 200 miles away</h2>
    <img src="/art/gazette.webp" width="1280" height="840" alt="Block print of a cell seen through bars, a man standing inside.">
    <p>Port Albany bank emptied at 3 pm. Governor confirms prisoner was "definitely in his cell at the time, as he has been every time."</p>
    <p>Asked whether this raised any questions, the Governor said that it did not, and that questions should be submitted on Form 30.</p>
    <h3>New form announced for requesting forms</h3>
    <p>Form 30-A replaces Form 30, which was found to be a form. Existing requests remain valid until they are not.</p>
  </article>`;
}

export function book(s: GameState): string {
  const plant = s.seen.plant
    ? `<b><s>A plant of my own</s></b><p>Have one. He is doing well. He does not know his name yet.</p><span class="done">done, sort of</span>`
    : `<b>A plant of my own</b><p>There is one on the sill. It was here before me. Does that count?</p>`;
  return `<article class="book">
    <p class="kicker">The Book of Freedom · page 1</p>
    <h2>Things I would quite like to do</h2>
    <div class="entry"><img src="/art/pastry.webp" width="840" height="840" alt="Pencil and watercolour sketch of a cinnamon roll on a plate."><div><b>A cinnamon roll, still warm</b><p>Not the one on the desk. That one is for emergencies.</p></div></div>
    <div class="entry"><img src="/art/cup.webp" width="840" height="840" alt="Pencil and watercolour sketch of a striped mug."><div><b>A coffee somebody else made</b><p>In a cup with a saucer. I would sit down for it.</p></div></div>
    <div class="entry"><img src="/art/plant.webp" width="840" height="840" alt="Pencil and watercolour sketch of a plant in a pot."><div>${plant}</div></div>
    <div class="blank">something with ducks?<br>(find out where the ducks are)</div>
    <p class="tot">Afternoons out so far: none. Day ${s.day}.</p>
  </article>`;
}
