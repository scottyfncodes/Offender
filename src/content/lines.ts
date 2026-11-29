// Everything anyone says or thinks. Short lines, plain words, nobody winks.
import type { TimeOfDay } from '../core/state';

export const TIME_NAME: Record<TimeOfDay, string> = { morning: 'Morning', evening: 'Evening', night: 'Night' };

export const PLANT = {
  water: 'He gives the plant the last of his water. It does not thank him. It never does. He respects that.',
  watered: {
    morning: 'New leaf coming, on the left. He has been told not to name it. He has named it.',
    evening: 'It leans toward the window. He knows the feeling.',
    night: 'Asleep, presumably. He keeps his voice down anyway.',
  } satisfies Record<TimeOfDay, string>,
};

export const WINDOW_VIEW: Record<TimeOfDay, string> = {
  morning: 'Lower Mossgate. The big wheel is not turning yet. Somebody down there is making toast.',
  evening: 'The roofs go orange about now. From here the wheel is the size of a button.',
  night: 'A few lights still on. He wonders who is up, and whether they have biscuits.',
};

export const LAMP = { on: 'Click. The good light.', off: 'Click. Saving the bulb. It is his third.' };
export const RADIO = { on: 'The radio finds something. Mostly it finds this.', off: 'He turns it off mid-song, and apologises to it.' };
export const ROLL = [
  'A cinnamon roll, from before. He is saving it. He is not sure what for.',
  'Still saving it.',
  'It will keep. He has checked. He checks most days.',
];
export const DOOR_LOCKED = 'Locked. It usually is, at this hour. He tries it gently, so as not to seem pushy.';
export const END_DOOR = {
  east: 'This one goes somewhere. Not today.',
  west: 'The door behind Officer Doyle. Officer Doyle is in front of it on purpose.',
};

export const REST: Record<TimeOfDay, { label: string; card: string; line: string }> = {
  morning: { label: 'Sit a while', card: 'Evening', line: 'He sits on the end of the bed for a minute. It turns out to be most of the day.' },
  evening: { label: 'Turn in', card: 'Night', line: 'Lights out. The door slides across. Somebody down the block says goodnight to nobody in particular.' },
  night: { label: 'Go to sleep', card: 'Morning', line: 'He sleeps well. He always has. It annoys people.' },
};

export interface Reply { label: string; then: string; }
export interface Talk { speaker: string; text: string; replies?: Reply[]; }

export const DOYLE_TALK: Record<TimeOfDay, { first: Talk; after: string[] }> = {
  morning: {
    first: { speaker: 'Officer Doyle', text: 'Seven across. "Small waterbird." Four letters.', replies: [
      { label: 'Duck.', then: 'Doyle counts on his fingers. "Duck." He writes it in, in pen. He always uses pen.' },
      { label: 'Teal.', then: '"Teal." Doyle looks at him for a while. "You have thought about ducks before."' },
      { label: 'Say nothing, politely.', then: 'Doyle nods, as if that was also an answer, and goes back to it.' },
    ] },
    after: ['"Morning, 212." He does not look up. It is still friendly, somehow.', 'Doyle is on fourteen down. It is going badly. Best left.'],
  },
  evening: {
    first: { speaker: 'Officer Doyle', text: 'Nine down. "Somewhere you would rather be." Five letters. Don\'t.', replies: [
      { label: 'Beach.', then: '"Beach." It fits. Doyle seems disappointed that it fits.' },
      { label: 'Right here.', then: 'Doyle counts. "That is nine letters, and a lie." He almost smiles.' },
      { label: 'Say nothing, politely.', then: '"Thought not." He folds the paper over, quite gently.' },
    ] },
    after: ['"Count is in ten minutes. Be somewhere I can count you."', 'Doyle is looking at the ceiling light as if it owes him money.'],
  },
  night: {
    first: { speaker: 'Officer Doyle', text: '...', replies: [] },
    after: ['...'],
  },
};

export const WALT_TALK: Record<TimeOfDay, string[]> = {
  morning: [
    '"Norman." Walt holds up his book without lowering it. This is how Walt waves.',
    '"The tea any better?" It is not. "No," says Walt, pleased. "It never is."',
  ],
  evening: [
    '"Forty-one years I have watched that light go across the wall. It has never once been late."',
    '"You get a good sunset on your side. I get the car park." Walt does not sound sorry about it.',
  ],
  night: ['Across the corridor, Walt\'s lamp is still on. A page turns.'],
};

export const WELCOME = 'Cell 14. Bed, desk, window, plant. He has had worse rooms, and paid for them.';
export const CORRIDOR_FIRST = 'C Block. Eleven other doors. He has said good morning to most of them.';
export const SAVE_RESTORED = 'Something went wrong with his memory of yesterday. An earlier one has been used instead.';
