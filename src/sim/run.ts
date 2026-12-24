// One night: ten rooms, a choice of tricks between them, and what it all comes to. Pure: state in, state out.
import type { GameState, RunState } from '../core/state';
import { rng, hash } from '../core/rng';
import { ROOMS, WINGS, RoomDef, Wing } from '../content/rooms';
import { TRICKS, UPGRADES, makeKit, trick, Kit } from '../content/tricks';
import { POSTCARDS } from '../content/words';
import type { RoomStats } from './room';

export interface Stop { def: RoomDef; mirror: boolean; seed: number; wing: Wing; }
export const LENGTH = 10;

/** The rooms of a night, decided by its seed. Two from each wing, and the last wall always last. */
export function plan(run: Pick<RunState, 'seed'>, firstEver = false): Stop[] {
  const r = rng(run.seed), out: Stop[] = [];
  for (const wing of WINGS) {
    const pool = ROOMS.filter(d => d.wing === wing);
    const two = wing === 'gate' ? pool : r.shuffle(pool).slice(0, 2);
    if (wing === 'block') { const first = pool.find(d => d.first)!; if (firstEver) { two[0] = first; if (two[1] === first) two[1] = pool.find(d => d.id === 'crossword')!; } else two.sort((a, b) => Number(b.first ?? 0) - Number(a.first ?? 0)); }
    for (const def of two) out.push({ def, wing, mirror: firstEver && out.length === 0 ? false : r.next() < 0.5, seed: r.int(0xffffffff) });
  }
  return out;
}
export const kitOf = (s: GameState, run: RunState): Kit => makeKit(run.tricks, s.upgrades);

export function begin(s: GameState, seed: number, daily: string | null = null, level = s.level): GameState {
  const kit = makeKit({}, s.upgrades), tricks: Record<string, number> = {};
  let excuses = kit.excuse, marbles = Math.min(kit.pocket, 2 + (s.upgrades.pockets ?? 0));
  if (s.upgrades.start) { const t = rng(seed ^ 0x5bd1).pick(TRICKS.filter(t => t.rarity < 3 && !t.now)); tricks[t.id] = 1; }
  const run: RunState = { seed: daily ? hash('offender ' + daily) : seed >>> 0, daily, level: daily ? 0 : level, index: 0, tricks, excuses, marbles, noodles: 0, streak: 0, offer: null,
    tally: { time: 0, spotted: 0, clean: 0, pinched: 0, slips: 0, hides: 0, digs: 0, excuses: 0, bestStreak: 0 } };
  return { ...s, run };
}

export interface Pay { found: number; clean: number; swift: number; total: number; streak: number; isClean: boolean; all: boolean; }
/** What a crossed room is worth. A clean room is one where nobody spotted him. */
export function settle(run: RunState, st: RoomStats, kit: Kit): Pay {
  const isClean = st.spotted === 0 && st.excuses === 0, streak = isClean ? run.streak + 1 : 0, all = st.noodlesAll > 0 && st.noodles >= st.noodlesAll;
  const found = Math.round(st.noodles * kit.pay), clean = isClean ? Math.round(Math.min(10, 2 + streak) * kit.pay) : 0, swift = st.time < 30 ? 3 : 0;
  return { found, clean, swift, total: found + clean + swift + (all ? 5 : 0), streak, isClean, all };
}
const addUp = (run: RunState, st: RoomStats, clean: boolean): RunState['tally'] => { const t = run.tally; return { time: t.time + st.time, spotted: t.spotted + st.spotted, clean: t.clean + (clean ? 1 : 0), pinched: t.pinched + st.pinched, slips: t.slips + st.slips, hides: t.hides + st.hides, digs: t.digs + st.digs, excuses: t.excuses + st.excuses, bestStreak: Math.max(t.bestStreak, clean ? run.streak + 1 : 0) }; };

/** He got through. Pays him, and lays out three tricks unless that was the last room. */
export function cross(s: GameState, st: RoomStats, excuses: number, marbles: number): { state: GameState; pay: Pay; free: boolean } {
  const run = s.run!, kit = kitOf(s, run), pay = settle(run, st, kit), index = run.index + 1, free = index >= LENGTH;
  const next: RunState = { ...run, index, excuses, marbles, noodles: run.noodles + pay.total, streak: pay.streak, tally: addUp(run, st, pay.isClean), offer: null };
  if (!free) next.offer = offer(s, next);
  return { state: { ...s, noodles: s.noodles + pay.total, run: next, best: { ...s.best, streak: Math.max(s.best.streak, pay.streak) } }, pay, free };
}
/** Three different tricks he can still use. Rarer ones turn up more as he gets further. */
export function offer(s: GameState, run: RunState): string[] {
  const r = rng(run.seed ^ Math.imul(run.index + 1, 0x9e3779b1)), eye = s.upgrades.eyeful ?? 0, n = eye >= 2 ? 4 : 3, out: string[] = [];
  const pool = TRICKS.filter(t => (run.tricks[t.id] ?? 0) < t.max);
  while (out.length < n) {
    const left = pool.filter(t => !out.includes(t.id)); if (!left.length) break;
    const w = left.map(t => t.rarity === 1 ? 10 : t.rarity === 2 ? 5 + run.index * 0.4 + eye * 3 : 1.6 + run.index * 0.35 + eye * 1.6);
    let x = r.next() * w.reduce((a, b) => a + b, 0), i = 0; while (i < left.length - 1 && (x -= w[i]) > 0) i++; out.push(left[i].id);
  }
  return out;
}
export function choose(s: GameState, id: string): GameState {
  const run = s.run!, t = trick(id); if (!run.offer?.includes(id) || !t) return s;
  const tricks = { ...run.tricks, [id]: (run.tricks[id] ?? 0) + 1 }, kit = makeKit(tricks, s.upgrades);
  return { ...s, seen: { ...s.seen, ['t.' + id]: true }, run: { ...run, tricks, offer: null, excuses: run.excuses + (t.now?.excuses ?? 0), marbles: Math.min(kit.pocket, run.marbles + (t.now?.marbles ?? 0)) } };
}

export interface Night { out: boolean; depth: number; room: string; wing: Wing; noodles: number; added: number; tally: RunState['tally']; record: boolean; postcard: string | null; level: number; daily: string | null; }
/** The night is over, one way or the other. Nothing he had is taken from him. The sentence gets longer. */
export function finish(s: GameState, out: boolean, st: RoomStats | null): { state: GameState; night: Night } {
  const run = s.run!, stop = plan(run, !s.seen.played)[Math.min(run.index, LENGTH - 1)], depth = run.index, bonus = out ? 40 + 10 * run.level : 0, picked = st && !out ? Math.round(st.noodles * kitOf(s, run).pay) : 0;
  const tally = st && !out ? { ...addUp(run, st, false), clean: run.tally.clean } : run.tally, added = out ? 12 : 1 + Math.floor(depth / 2);
  const left = POSTCARDS.filter(p => !s.postcards.includes(p.id)), postcard = out && left.length ? left[0].id : null, today = run.daily;
  const state: GameState = { ...s, run: null, seen: { ...s.seen, played: true }, night: s.night + 1, sentence: s.sentence + added, noodles: s.noodles + picked + bonus, escapes: s.escapes + (out ? 1 : 0),
    level: out && !run.daily && run.level === s.level ? Math.min(8, s.level + 1) : s.level,
    best: { ...s.best, depth: Math.max(s.best.depth, depth), fastest: out ? (s.best.fastest ? Math.min(s.best.fastest, tally.time) : tally.time) : s.best.fastest },
    daily: today ? { date: today, depth: s.daily.date === today ? Math.max(s.daily.depth, depth) : depth, out: out || (s.daily.date === today && s.daily.out) } : s.daily,
    postcards: postcard ? [...s.postcards, postcard] : s.postcards };
  return { state, night: { out, depth, room: stop.def.name, wing: stop.wing, noodles: run.noodles + picked + bonus, added, tally, record: !!s.seen.played && depth > s.best.depth, postcard, level: run.level, daily: run.daily } };
}
export const costOf = (s: GameState, id: string): number | null => { const u = UPGRADES.find(u => u.id === id); return u ? u.cost[s.upgrades[id] ?? 0] ?? null : null; };
export function buy(s: GameState, id: string): GameState {
  const c = costOf(s, id); if (c === null || c > s.noodles) return s;
  return { ...s, noodles: s.noodles - c, upgrades: { ...s.upgrades, [id]: (s.upgrades[id] ?? 0) + 1 } };
}
