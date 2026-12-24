// Saves are sacred: versioned, validated, migrated, backed up, never silently dropped.
import { GameState, RunState, SAVE_VERSION, initialState } from './state';

export const SAVE_KEY = 'offender.save';
export const BACKUP_KEY = 'offender.save.backup';

export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void; }
export interface SaveFile { version: number; savedAt: string; state: GameState; }
export type LoadResult =
  | { kind: 'none' }
  | { kind: 'ok'; state: GameState; fromBackup: boolean }
  | { kind: 'corrupt'; reason: string };

/** Ordered migrations: index n upgrades a version n+1 state to n+2. Version 1 is the first. */
const MIGRATIONS: Array<(old: any) => any> = [
  // 1 was the quiet slice: a cell, a corridor and a count of days. The days become nights already served.
  old => {
    const s = initialState(new Date(0));
    return { ...s, meta: { createdAt: old?.meta?.createdAt, playSeconds: old?.meta?.playSeconds }, night: old?.day, settings: { sound: old?.settings?.sound, music: true } };
  },
];

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isBoolMap = (v: unknown): v is Record<string, boolean> => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(x => typeof x === 'boolean');
const isNumMap = (v: unknown): v is Record<string, number> => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(isNum);

const isCount = (v: unknown, max = 1e9): v is number => isNum(v) && Number.isInteger(v) && v >= 0 && v <= max;
const isCounts = (v: unknown): v is Record<string, number> => isNumMap(v) && Object.values(v).every(x => isCount(x, 99));
const isWords = (v: unknown, max: number): v is string[] => Array.isArray(v) && v.length <= max && v.every(x => typeof x === 'string' && x.length < 40);

function cleanRun(r: any): RunState | null {
  if (!r || typeof r !== 'object') return null; const t = r.tally;
  if (!isCount(r.seed, 0xffffffff) || !(r.daily === null || (typeof r.daily === 'string' && r.daily.length < 20)) || !isCount(r.level, 50) || !isCount(r.index, 50)) return null;
  if (!isCounts(r.tricks) || !isCount(r.excuses, 99) || !isCount(r.marbles, 99) || !isCount(r.noodles) || !isCount(r.streak, 99) || !(r.offer === null || isWords(r.offer, 6))) return null;
  const keys = ['time', 'spotted', 'clean', 'pinched', 'slips', 'hides', 'digs', 'excuses', 'bestStreak'] as const;
  if (!t || typeof t !== 'object' || !keys.every(k => isNum(t[k]) && t[k] >= 0)) return null;
  return { seed: r.seed, daily: r.daily, level: r.level, index: r.index, tricks: { ...r.tricks }, excuses: r.excuses, marbles: r.marbles, noodles: r.noodles, streak: r.streak, offer: r.offer ? [...r.offer] : null,
    tally: Object.fromEntries(keys.map(k => [k, t[k]])) as RunState['tally'] };
}

/** Returns a clean GameState, or a reason it cannot be trusted. Anything read from storage is untrusted. */
export function validate(s: any): { ok: true; state: GameState } | { ok: false; reason: string } {
  const bad = (reason: string) => ({ ok: false as const, reason });
  if (!s || typeof s !== 'object') return bad('not an object');
  if (s.version !== SAVE_VERSION) return bad(`version ${s.version}`);
  if (!s.meta || typeof s.meta.createdAt !== 'string' || !isNum(s.meta.playSeconds)) return bad('meta');
  if (!isCount(s.night, 1e6) || s.night < 1) return bad('night');
  if (!isCount(s.sentence) || !isCount(s.noodles) || !isCount(s.escapes) || !isCount(s.level, 50)) return bad('totals');
  if (!isCounts(s.upgrades) || !isBoolMap(s.seen) || !isWords(s.postcards, 99)) return bad('records');
  if (!s.best || !isCount(s.best.depth, 50) || !isCount(s.best.streak, 99) || !isNum(s.best.fastest) || s.best.fastest < 0) return bad('best');
  if (!s.daily || typeof s.daily.date !== 'string' || s.daily.date.length > 20 || !isCount(s.daily.depth, 50) || typeof s.daily.out !== 'boolean') return bad('daily');
  if (!s.settings || typeof s.settings.sound !== 'boolean' || typeof s.settings.music !== 'boolean') return bad('settings');
  return { ok: true, state: {
    version: SAVE_VERSION, meta: { createdAt: s.meta.createdAt, playSeconds: Math.max(0, s.meta.playSeconds) },
    night: s.night, sentence: s.sentence, noodles: s.noodles, upgrades: { ...s.upgrades }, escapes: s.escapes, level: s.level,
    best: { depth: s.best.depth, streak: s.best.streak, fastest: s.best.fastest }, daily: { date: s.daily.date, depth: s.daily.depth, out: s.daily.out },
    postcards: [...s.postcards], seen: { ...s.seen }, run: cleanRun(s.run), settings: { sound: s.settings.sound, music: s.settings.music },     // a damaged run costs the run, never the career
  } };
}

export function migrate(raw: any): any {
  let s = raw;
  while (s && typeof s === 'object' && Number.isInteger(s.version) && s.version >= 1 && s.version < SAVE_VERSION) {
    s = MIGRATIONS[s.version - 1](s);
  }
  return s;
}

function parse(text: string | null): { ok: true; state: GameState } | { ok: false; reason: string } {
  if (text == null) return { ok: false, reason: 'missing' };
  let file: any;
  try { file = JSON.parse(text); } catch { return { ok: false, reason: 'not JSON' }; }
  if (!file || typeof file !== 'object' || !('state' in file)) return { ok: false, reason: 'no state' };
  return validate(migrate(file.state));
}

export function load(store: Store): LoadResult {
  let main: string | null, backup: string | null;
  try { main = store.getItem(SAVE_KEY); backup = store.getItem(BACKUP_KEY); } catch { return { kind: 'none' }; }
  if (main == null && backup == null) return { kind: 'none' };
  const a = parse(main);
  if (a.ok) return { kind: 'ok', state: a.state, fromBackup: false };
  const b = parse(backup);
  if (b.ok) return { kind: 'ok', state: b.state, fromBackup: true };
  return { kind: 'corrupt', reason: a.reason };
}

/** Writes the save, keeping the previous good one as a backup. Returns false if storage refused. */
export function save(store: Store, state: GameState, now: Date = new Date()): boolean {
  const file: SaveFile = { version: SAVE_VERSION, savedAt: now.toISOString(), state };
  try {
    const prev = store.getItem(SAVE_KEY);
    if (prev != null && parse(prev).ok) store.setItem(BACKUP_KEY, prev);
    store.setItem(SAVE_KEY, JSON.stringify(file));
    return true;
  } catch { return false; }
}
