// What Norman picks up on the way (for one night) and what Walt sells him (for good).
export type Rarity = 1 | 2 | 3;

/** Everything the rules read about how good he is tonight. */
export interface Kit {
  sneak: number; sprint: number; wind: number; hush: number; notice: number; dig: number; pocket: number; reach: number; pinch: number; anySide: boolean;
  camBlind: boolean; basket: boolean; slowmo: number; pay: number; firstLook: boolean; routes: boolean; spread: number; slip: number; dogs: boolean; excuse: number; cooldown: number;
}
export const BASE_KIT: Readonly<Kit> = {
  sneak: 2.25, sprint: 4.1, wind: 2.4, hush: 1, notice: 1, dig: 1.7, pocket: 3, reach: 0.62, pinch: 1.15, anySide: false,
  camBlind: false, basket: false, slowmo: 0, pay: 1, firstLook: false, routes: false, spread: 0.62, slip: 3.4, dogs: false, excuse: 2, cooldown: 1,
};

export interface Trick { id: string; name: string; text: string; say: string; rarity: Rarity; max: number; apply(k: Kit, n: number): void; now?: { marbles?: number; excuses?: number }; }
export const TRICKS: readonly Trick[] = [
  { id: 'socks', name: 'Bed socks', text: 'Running is 40% quieter.', say: 'Worn over the slippers.', rarity: 1, max: 2, apply: (k, n) => { k.hush *= 0.6 ** n; } },
  { id: 'tea', name: 'Strong tea', text: 'Run half as long again.', say: 'Four bags. One mug.', rarity: 1, max: 3, apply: (k, n) => { k.wind *= 1 + 0.5 * n; } },
  { id: 'spoon', name: 'The good spoon', text: 'Dig twice as fast, and silently.', say: 'From the Governor\'s own set.', rarity: 1, max: 1, apply: k => { k.dig *= 0.45; } },
  { id: 'marbles', name: 'More marbles', text: '+3 marbles, and room for them.', say: 'People keep asking if he has lost his.', rarity: 1, max: 3, apply: (k, n) => { k.pocket += 2 * n; }, now: { marbles: 3 } },
  { id: 'excuse', name: 'A better excuse', text: '+1 excuse, right now.', say: '"I was sleepwalking" is wearing thin.', rarity: 2, max: 4, apply: () => {}, now: { excuses: 1 } },
  { id: 'fingers', name: 'Light fingers', text: 'Pick a pocket from further off, and from any side.', say: 'He gives most of it back.', rarity: 2, max: 1, apply: k => { k.pinch = 1.75; k.anySide = true; } },
  { id: 'beige', name: 'Beige', text: 'Guards take 30% longer to notice him.', say: 'It is hard to describe a man in beige.', rarity: 2, max: 2, apply: (k, n) => { k.notice *= 0.7 ** n; } },
  { id: 'magpie', name: 'Magpie', text: 'Noodles come to him from three squares away.', say: 'Nobody has explained this.', rarity: 1, max: 1, apply: k => { k.reach = 2.6; } },
  { id: 'carrots', name: 'Carrots', text: 'See where every guard is about to walk.', say: 'He has been eating them since Tuesday.', rarity: 1, max: 1, apply: k => { k.routes = true; } },
  { id: 'basket', name: 'Laundry basket', text: 'Stand still for a moment and he is laundry.', say: 'Nobody has ever arrested laundry.', rarity: 3, max: 1, apply: k => { k.basket = true; } },
  { id: 'butter', name: 'Butterfingers', text: 'Marbles roll twice as wide. Guards stay down longer.', say: 'Do not ask where the butter came from.', rarity: 2, max: 1, apply: k => { k.spread = 1.25; k.slip = 5.5; } },
  { id: 'lanyard', name: 'A lanyard', text: 'Cameras and searchlights think he works here.', say: 'It says GRAHAM.', rarity: 2, max: 1, apply: k => { k.camBlind = true; } },
  { id: 'calm', name: 'Unnatural calm', text: 'Time slows when somebody first spots him.', say: 'His pulse has never been above sixty.', rarity: 3, max: 1, apply: k => { k.slowmo = 2.2; } },
  { id: 'eye', name: 'A blind eye', text: 'The first look in every room does not count.', say: 'Doyle owes him for seven across.', rarity: 3, max: 1, apply: k => { k.firstLook = true; } },
  { id: 'biscuit', name: 'Dog biscuits', text: 'Dogs adore him. They sleep through anything.', say: 'Their names are Pepper and Clive.', rarity: 1, max: 1, apply: k => { k.dogs = true; } },
  { id: 'slippers', name: 'New slippers', text: 'He sneaks 15% faster.', say: 'Still got the tag on.', rarity: 1, max: 3, apply: (k, n) => { k.sneak *= 1 + 0.15 * n; } },
  { id: 'coupon', name: 'Commissary coupon', text: 'Noodles are worth double tonight.', say: 'Expires never. Somebody made a mistake.', rarity: 2, max: 1, apply: k => { k.pay *= 2; } },
  { id: 'wind', name: 'Second wind', text: 'Gets his breath back twice as fast.', say: 'The first one was not up to much.', rarity: 1, max: 2, apply: (k, n) => { k.cooldown *= 2 ** n; } },
];
export const trick = (id: string): Trick | undefined => TRICKS.find(t => t.id === id);

export interface Upgrade { id: string; name: string; text: (n: number) => string; say: string; cost: number[]; apply(k: Kit, n: number): void; }
export const UPGRADES: readonly Upgrade[] = [
  { id: 'story', name: 'Cover story', text: () => 'Start every night with one more excuse.', say: '"You need better lies, Norman."', cost: [60, 180, 420], apply: (k, n) => { k.excuse += n; } },
  { id: 'lungs', name: 'Yard laps', text: () => 'Run 20% longer.', say: '"Forty-one years of laps. Look at me."', cost: [30, 70, 140, 260], apply: (k, n) => { k.wind *= 1 + 0.2 * n; } },
  { id: 'pockets', name: 'Deep pockets', text: () => 'Start with one more marble, and carry one more.', say: '"I had a sock full, once."', cost: [35, 80, 160, 300], apply: (k, n) => { k.pocket += n; } },
  { id: 'soles', name: 'Felt soles', text: () => 'Running is 15% quieter.', say: '"The floor only tells on you if you let it."', cost: [40, 100, 220], apply: (k, n) => { k.hush *= 0.85 ** n; } },
  { id: 'face', name: 'A forgettable face', text: () => 'Guards take 10% longer to notice him.', say: '"You have got the raw materials."', cost: [50, 130, 280], apply: (k, n) => { k.notice *= 0.9 ** n; } },
  { id: 'eyeful', name: 'A good eye', text: n => n ? 'Four tricks to choose from, not three.' : 'Better tricks turn up more often.', say: '"Look at the thing behind the thing."', cost: [90, 260], apply: () => {} },
  { id: 'start', name: 'A head start', text: () => 'Start each night with a trick already up his sleeve.', say: '"I will leave something under your pillow."', cost: [120], apply: () => {} },
  { id: 'thrift', name: 'Thrift', text: () => 'Every noodle is worth 25% more.', say: '"Look after the noodles."', cost: [80, 200, 450], apply: (k, n) => { k.pay *= 1 + 0.25 * n; } },
];

export function makeKit(tricks: Readonly<Record<string, number>>, upgrades: Readonly<Record<string, number>>): Kit {
  const k: Kit = { ...BASE_KIT };
  for (const u of UPGRADES) if (upgrades[u.id]) u.apply(k, upgrades[u.id]);
  for (const t of TRICKS) if (tricks[t.id]) t.apply(k, tricks[t.id]);
  return k;
}
