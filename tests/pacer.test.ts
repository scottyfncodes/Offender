import { describe, it, expect } from 'vitest';
import { Pacer, ladder, PACE } from '../src/world/pacer';

/**
 * A phone, roughly: a display that offers a frame every `vsync` ms, and a GPU that takes `cost(ratio)` ms
 * to draw one. A frame that takes longer than a vsync lands on a later one.
 */
function run(p: Pacer, ms: number, cost: (ratio: number, t: number) => number, vsync = 1000 / 60, t0 = 0) {
  let t = t0; const draws: number[] = [];
  while (t < t0 + ms) {
    const draw = p.frame(t);
    let next = vsync;
    if (draw) { draws.push(t); next = Math.max(1, Math.ceil(cost(p.ratio, t) / vsync - 1e-9)) * vsync; }
    t += next;
  }
  return { t, draws };
}
const noise = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fps = (draws: number[], from: number) => { const d = draws.filter(x => x >= from); return d.length / ((d[d.length - 1] - d[0]) / 1000); };

describe('frame pacing', () => {
  it('builds a ladder from sharp to calm', () => {
    expect(ladder(2)).toEqual([{ ratio: 2, every: 1 }, { ratio: 1.75, every: 1 }, { ratio: 1.5, every: 1 }, { ratio: 1.25, every: 1 },
      { ratio: 1.5, every: 2 }, { ratio: 1.25, every: 2 }, { ratio: 1, every: 2 }]);
    expect(ladder(1)).toEqual([{ ratio: 1, every: 1 }, { ratio: 1, every: 2 }]);
  });
  it('leaves a device that keeps up at full sharpness', () => {
    const p = new Pacer(2); run(p, 60000, () => 9);
    expect(p.level).toBe(0); expect(p.ratio).toBe(2);
  });
  it('does not mistake Low Power Mode (30 Hz frames) for struggling', () => {
    const p = new Pacer(2); run(p, 60000, () => 9, 1000 / 30);
    expect(p.level).toBe(0);
  });
  it('draws fewer pixels when frames are late, and settles where they are not', () => {
    const p = new Pacer(2); const r = run(p, 45000, ratio => 4.6 * ratio * ratio);      // 18.4 ms at 2, 14.1 at 1.75: a steady 30 that is the GPU's
    expect(p.ratio).toBe(1.75); expect(p.every).toBe(1);
    expect(fps(r.draws, 30000)).toBeGreaterThan(55);
    const q = new Pacer(2), rnd = noise(3); run(q, 30000, ratio => 5.2 * ratio * ratio * (0.9 + 0.2 * rnd()));   // an uneven one: late now and then
    expect(q.ratio).toBeLessThan(2); expect(q.every).toBe(1);
  });
  it('wins sharpness back after a slow patch, which the old rule never did on a 60 Hz screen', () => {
    const p = new Pacer(2), rnd = noise(5); run(p, 6000, () => 10 + 30 * rnd());       // a few seconds of something heavy
    expect(p.level).toBeGreaterThan(0);
    run(p, 60000, () => 9, 1000 / 60, 6000);
    expect(p.level).toBe(0);
  });
  it('falls back to an even 30 fps when even the lowest sharp level cannot keep up', () => {
    const p = new Pacer(2), rnd = noise(7); const r = run(p, 40000, ratio => 14 * ratio * (0.8 + 0.4 * rnd()));   // late often, even at 1.25
    expect(p.every).toBe(2);
    const late = r.draws.filter(x => x > 10000), gaps = late.slice(1).map((x, i) => x - late[i]);
    expect(gaps.filter(g => Math.abs(g - 1000 / 30) < 1).length / gaps.length).toBeGreaterThan(0.9);   // evenly spaced, apart from rare tries at 60
    expect(fps(r.draws, 10000)).toBeGreaterThan(29); expect(fps(r.draws, 10000)).toBeLessThan(33);
  });
  it('does not keep retrying a level it cannot hold', () => {
    const p = new Pacer(2); let ups = 0, was = 0;
    let t = 0; while (t < 300000) { const r = run(p, 1000, ratio => 4.6 * ratio * ratio, 1000 / 60, t); t = r.t; if (p.level < was) ups++; was = p.level; }
    expect(ups).toBeLessThan(8);                                                       // five minutes: a handful of probes, not one every eight seconds
    expect(p.ratio).toBe(1.75);
  });
  it('ignores the warm-up and a return from a hidden tab', () => {
    const p = new Pacer(2); run(p, PACE.warmUp - 100, () => 60);
    expect(p.level).toBe(0);
    run(p, 2000, () => 9, 1000 / 60, PACE.warmUp);
    p.frame(10000);                                                                     // the tab was hidden for six seconds
    run(p, 400, () => 9, 1000 / 60, 10016);
    expect(p.level).toBe(0);
  });
  it('treats a steady 30 it cannot improve on as the display, and keeps the picture sharp', () => {
    const p = new Pacer(2); const r = run(p, 60000, ratio => 14 * ratio);              // 17.5 ms even at 1.25: steady 30 whatever it does
    expect(p.ratio).toBe(2); expect(fps(r.draws, 50000)).toBeCloseTo(30, 0);
  });
  it('takes a device managing only a few frames a second all the way down', () => {
    const p = new Pacer(2); run(p, 30000, ratio => 60 * ratio);
    expect(p.level).toBe(p.levels.length - 1);
  });
  it('can be pinned for a test on a real phone', () => {
    const p = new Pacer(2, { ratio: 1.5, every: 2 }); const r = run(p, 10000, () => 60);
    expect(p.ratio).toBe(1.5); expect(fps(r.draws, 2000)).toBeLessThan(31);
  });
});
