// Saves are sacred: versioned, validated, migrated, backed up, never silently dropped.
import { GameState, SAVE_VERSION, TIMES } from './state';

export const SAVE_KEY = 'offender.save';
export const BACKUP_KEY = 'offender.save.backup';

export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void; }
export interface SaveFile { version: number; savedAt: string; state: GameState; }
export type LoadResult =
  | { kind: 'none' }
  | { kind: 'ok'; state: GameState; fromBackup: boolean }
  | { kind: 'corrupt'; reason: string };

/** Ordered migrations: index n upgrades a version n+1 state to n+2. Version 1 is the first. */
const MIGRATIONS: Array<(old: any) => any> = [];

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isBoolMap = (v: unknown): v is Record<string, boolean> => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(x => typeof x === 'boolean');
const isNumMap = (v: unknown): v is Record<string, number> => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(isNum);

/** Returns a clean GameState, or a reason it cannot be trusted. Anything read from storage is untrusted. */
export function validate(s: any): { ok: true; state: GameState } | { ok: false; reason: string } {
  const bad = (reason: string) => ({ ok: false as const, reason });
  if (!s || typeof s !== 'object') return bad('not an object');
  if (s.version !== SAVE_VERSION) return bad(`version ${s.version}`);
  if (!s.meta || typeof s.meta.createdAt !== 'string' || !isNum(s.meta.playSeconds)) return bad('meta');
  if (!Number.isInteger(s.day) || s.day < 1 || s.day > 1e6) return bad('day');
  if (!TIMES.includes(s.time)) return bad('time');
  if (!s.norman || !isNum(s.norman.x) || !isNum(s.norman.z) || !isNum(s.norman.yaw)) return bad('norman');
  if (Math.abs(s.norman.x) > 50 || Math.abs(s.norman.z) > 50) return bad('norman out of bounds');
  const c = s.cell;
  if (!c || typeof c.lampOn !== 'boolean' || typeof c.radioOn !== 'boolean' || typeof c.plantWatered !== 'boolean') return bad('cell');
  if (!isBoolMap(s.seen) || !isNumMap(s.talks)) return bad('records');
  if (!s.settings || typeof s.settings.sound !== 'boolean') return bad('settings');
  const state: GameState = {
    version: SAVE_VERSION,
    meta: { createdAt: s.meta.createdAt, playSeconds: Math.max(0, s.meta.playSeconds) },
    day: s.day, time: s.time,
    norman: { x: s.norman.x, z: s.norman.z, yaw: s.norman.yaw },
    cell: { lampOn: c.lampOn, radioOn: c.radioOn, plantWatered: c.plantWatered },
    seen: { ...s.seen }, talks: { ...s.talks },
    settings: { sound: s.settings.sound },
  };
  return { ok: true, state };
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
