// Everything anyone says, thinks or prints. Short lines, plain words, nobody winks.
import type { Wing } from './rooms';
import type { Night } from '../sim/run';

export const BARKS = {
  huh: ['Hm?', 'Hello?', 'Who is that?', 'Was that a slipper?', 'Clive?', 'Is that you, Pepper?', 'Something moved.', 'Who left that there?'],
  spotted: ['Oi!', 'You there!', 'Stop that!', 'It is him!', 'Two-one-two!', 'Not again!', 'Slippers! Stop!', 'Norman!'],
  lost: ['Where did he...', 'He was just here.', 'He is quicker than he looks.', 'Vanished.'],
  shrug: ['Must be the pipes.', 'Nothing. As usual.', 'I need a holiday.', 'Probably a moth.', 'Not paid enough.', 'I will not write that down.', 'It is always the pipes.'],
  slip: ['Whoops', 'My hip!', 'Marbles?!', 'Who DOES that?', 'Oh, for...'],
  dazed: ['...right.', 'Is that a thing?', 'I suppose so.', 'Carry on, then?', 'Hm. Fair.'],
  dog: ['WOOF'],
} as const;

/** What he says when somebody has hold of his collar and he has one excuse left to spend. */
export const EXCUSES = [
  'I was sleepwalking. I still am.', 'I am looking for the toilet. I have been for some time.', 'I am from Head Office.', 'This is a drill. You are doing very well.',
  'I thought it was Tuesday.', 'I was returning a library book.', 'I heard a noise. It was me.', 'I am his twin. The other one is asleep.', 'You are dreaming. Lovely to see you, though.',
  'Would you hold this mug? Thank you.', 'I am testing the floor. It is a good floor.', 'I was told there would be cake.',
];
export const CAUGHT = ['Fair enough.', 'Worth it.', 'You got me. Is there tea?', 'I was going to turn round anyway.', 'Lovely evening for it.', 'Same time tomorrow?'];

export const NEED: Record<'key' | 'floorkey' | 'winch' | 'none', string> = { key: 'A guard has the key. Pinch it from behind.', floorkey: 'Find the key.', winch: 'Turn the winch, then stay out of sight until the gate opens.', none: 'Get to the door at the top.' };
export const WING_LINE: Record<Wing, string> = {
  block: 'Past the landing, quietly.', laundry: 'Sheets are for hiding in.', works: 'Mind the sawdust. It talks.', yard: 'Fresh air. Keep out of the lights.', gate: 'One gate. Then everywhere else.',
};

export interface Postcard { id: string; name: string; text: string; art: 'duck' | 'wheel' | 'cone' | 'sea' | 'bun' | 'tree' | 'kite' | 'tent' | 'fish'; }
/** One for every time he makes it. What he did with the afternoon before they found him. */
export const POSTCARDS: readonly Postcard[] = [
  { id: 'ducks', name: 'The duck pond', text: 'Eleven ducks. One of them seemed to know me.', art: 'duck' },
  { id: 'wheel', name: 'The big wheel', text: 'You can see the prison from the top. It looks nice from there.', art: 'wheel' },
  { id: 'cone', name: 'A proper ice cream', text: 'Two scoops. I was asked if I wanted a flake. I did.', art: 'cone' },
  { id: 'sea', name: 'The sea', text: 'It was exactly where I left it.', art: 'sea' },
  { id: 'bun', name: 'A bun, still warm', text: 'I ate it on a wall. Nobody asked me to get off the wall.', art: 'bun' },
  { id: 'tree', name: 'A tree', text: 'Sat under it. It is a very underrated activity.', art: 'tree' },
  { id: 'kite', name: 'Somebody else\'s kite', text: 'They let me hold it. For a whole minute I was in charge of a kite.', art: 'kite' },
  { id: 'fish', name: 'The aquarium', text: 'The fish are also inside for something they did not do.', art: 'fish' },
  { id: 'tent', name: 'A night in a tent', text: 'Smaller than my cell. Colder. Marvellous.', art: 'tent' },
];

const pick = <T,>(a: readonly T[], n: number): T => a[Math.abs(n) % a.length];
/** The morning paper. It gets the facts right and everything else wrong. */
export function headline(n: Night, seed: number): { head: string; body: string; side: string; sideBody: string } {
  const t = n.tally, opts: [boolean, string, string][] = [
    [n.out && t.spotted === 0, 'Nobody saw a thing', `Prisoner 212 crossed the whole of Mossgate without being seen by anybody. "We have watched the tapes," said the Governor. "They are very relaxing."`],
    [n.out && t.slips >= 3, 'Mastermind defeats guard with toys', `${t.slips} officers are recovering after what experts call "marbles". The fugitive was found the next afternoon, eating an ice cream.`],
    [n.out, 'Mossgate mastermind walks out', `He used the door. He was returned the following afternoon by an officer who had stopped to feed the ducks and recognised the cardigan.`],
    [n.depth === 0, 'Criminal genius foiled in first room', `The so-called Ghost of C Block was stopped almost immediately, in slippers, holding a mug. "He apologised," said an officer.`],
    [n.wing === 'gate', 'So close', `Prisoner 212 got as far as ${n.room}, where he could smell the sea. "He asked if he could look at it for a minute," said an officer. "So we both did."`],
    [t.slips >= 3, 'Marbles: a menace', `${t.slips} officers went down before the fugitive was cornered in ${n.room}. The Governor has banned marbles, spheres and "anything roundish".`],
    [t.excuses >= 2, 'Guards believed him, twice', `Caught ${t.excuses + 1} times in one night, Prisoner 212 talked his way out of ${t.excuses} of them. Officers say his reasons were "actually quite good".`],
    [t.hides >= 3, 'Fugitive found, eventually', `He had been in ${t.hides} different lockers. Officers in ${n.room} report the lockers are now "much tidier".`],
    [t.pinched >= 1, 'Keys go missing again', `An officer reported his keys stolen, then found, then stolen. A man in slippers was detained in ${n.room} to help with enquiries.`],
    [t.digs >= 1, 'Hole discovered. Man discovered in it', `Prisoner 212 was found in ${n.room} next to a hole and a spoon. He denied knowing the spoon.`],
    [t.spotted === 0, 'Perfect escape, right up to the end', `Until ${n.room}, nobody knew he had left. "Honestly, we were impressed," said an officer, who has been asked not to be.`],
    [true, `Nightingale held in ${n.room}`, `Notorious criminal Prisoner 212 was apprehended last night in a cardigan. The Governor called it "a victory for corridors".`],
    [true, 'Man out of bed', `Prisoner 212 was found in ${n.room} at a time when he should not have been. He was returned to his cell with, witnesses say, a full mug of tea.`],
  ];
  const fits = opts.filter(o => o[0]), special = fits.slice(0, Math.max(1, fits.length - 2)), use = n.out || n.depth === 0 ? fits[0] : pick([...special, ...fits], seed);
  const sides: [string, string][] = [
    ['New form for requesting forms', 'Form 30-A replaces Form 30, which was found to be a form.'], ['Dogs commended', 'Pepper and Clive have been awarded a medal, which they ate.'],
    ['Nightingale seen 200 miles away', 'A bank was emptied at 3 pm by a man who was in his cell. Police are satisfied.'], ['Crossword: apology', 'Yesterday\'s seven across had no answer. Officer Doyle has been informed.'],
    ['Canteen: soup', 'It is soup again.'], ['Governor\'s spoon still missing', 'It is one of a set of six. There were once six.'],
  ];
  const [side, sideBody] = pick(sides, seed >> 3); return { head: use[1], body: use[2], side, sideBody };
}
export const HUB_LINES = [
  'He has put the poster back up. Mostly straight.', 'Walt says the wall is thinner on Thursdays.', 'The plant has grown a leaf while he was out.', 'Somebody has made his bed. He suspects Doyle.',
  'He has rinsed the mug.', 'From the window you can see the wheel. It is a good wheel.', 'He sleeps well. He always has. It annoys people.',
];
export const SAVE_RESTORED = 'The last save was damaged. An earlier one has been used.';
