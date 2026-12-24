// Everything the player would be upset to lose. Nothing derived is stored.
export const SAVE_VERSION = 2;

/** One night's attempt, kept between rooms so that closing the tab costs at most the room he was in. */
export interface RunState {
  seed: number; daily: string | null; level: number; index: number;
  tricks: Record<string, number>; excuses: number; marbles: number; noodles: number; streak: number;
  tally: { time: number; spotted: number; clean: number; pinched: number; slips: number; hides: number; digs: number; excuses: number; bestStreak: number };
  /** The three on offer, if he is choosing. */
  offer: string[] | null;
}
export interface GameState {
  version: number;
  meta: { createdAt: string; playSeconds: number };
  night: number;                                  // counts up every time he is brought back
  sentence: number;                               // years. It does not go down
  noodles: number;
  upgrades: Record<string, number>;
  escapes: number;
  level: number;                                  // the highest security he has unlocked
  best: { depth: number; streak: number; fastest: number };       // fastest: seconds for a whole escape, 0 if none
  daily: { date: string; depth: number; out: boolean };
  postcards: string[];
  seen: Record<string, boolean>;                  // hints given, tricks met
  run: RunState | null;
  settings: { sound: boolean; music: boolean };
}
export const FIRST_SENTENCE = 412;

export function initialState(now: Date = new Date()): GameState {
  return {
    version: SAVE_VERSION, meta: { createdAt: now.toISOString(), playSeconds: 0 },
    night: 1, sentence: FIRST_SENTENCE, noodles: 0, upgrades: {}, escapes: 0, level: 0,
    best: { depth: 0, streak: 0, fastest: 0 }, daily: { date: '', depth: 0, out: false }, postcards: [], seen: {}, run: null, settings: { sound: true, music: true },
  };
}
