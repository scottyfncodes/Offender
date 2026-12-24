// The one source of chance in the rules. Same seed, same night.
export interface Rng { next(): number; int(n: number): number; pick<T>(a: readonly T[]): T; shuffle<T>(a: readonly T[]): T[]; }

export function rng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (n: number) => Math.floor(next() * n);
  return {
    next, int, pick: a => a[int(a.length)],
    shuffle: a => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = int(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; },
  };
}
/** A seed from words, so a date can name a night. */
export const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
