// Smooth before sharp. Decides, frame by frame, whether to draw and at what pixel ratio.
//
// It judges frames against the display's own rhythm, measured from the animation-frame intervals,
// rather than against a fixed number of milliseconds. That matters on a phone:
//   - On a 60 Hz screen a frame can never take less than 16.7 ms, so "faster than 14 ms" never happens
//     and a quality drop could never be undone. Here a level is won back by probing, after a long run
//     of frames that all arrived on time, and a probe that fails is not tried again for a while.
//   - In Low Power Mode Safari hands out frames at 30 Hz. That is the display's rhythm, not the game
//     struggling, so it is not a reason to draw fewer pixels. But a GPU that needs a little more than
//     a vsync also gives a steady 30, and the two look the same from here. So when frames come at a
//     steady 30, it tries the lowest sharp level once: if that brings 60 back, it climbs from there;
//     if not, the 30 is the display's, it goes back to full sharpness, and asks again only rarely.
// When even the lowest sharp level misses frames, it drops to drawing every other frame: an even
// 30 fps reads as calm, an uneven 40 to 60 reads as stutter.
// Pure: no DOM, no three.js. Times are milliseconds.

export interface Level { ratio: number; every: 1 | 2; }

/** Sharpest first. Full rate down to three quarters of a step below the cap, then half rate. */
export function ladder(maxRatio: number): Level[] {
  const out: Level[] = [], floor = Math.max(1, maxRatio - 0.75);
  for (let r = maxRatio; r >= floor - 1e-6; r -= 0.25) out.push({ ratio: +r.toFixed(2), every: 1 });
  for (let r = Math.max(1, maxRatio - 0.5); r >= 1 - 1e-6; r -= 0.25) out.push({ ratio: +r.toFixed(2), every: 2 });
  if (out[out.length - 1].every === 1) out.push({ ratio: 1, every: 2 });
  return out;
}

export const PACE = {
  warmUp: 1500,        // ignore the first frames: shaders, textures and the fade-in
  settle: 750,         // and the frames just after any change, which include the change itself
  window: 1200,        // judge over at least this long
  missOver: 0.12,      // drop a level when more than this share of frames are late
  upAfter: 8000,       // try a level back after this long with every frame on time
  probe: 4000,         // a drop this soon after a step up means the step up failed
  backoff: 15000,      // and that level is left alone this long, doubling each time, up to
  backoffMax: 240000,
} as const;

export class Pacer {
  readonly levels: Level[];
  private i = 0;
  private raws: number[] = [];
  private lastT = NaN; private lastDraw = NaN; private skipped = false;
  private judged: { t: number; miss: boolean }[] = [];
  private quietUntil = 0; private cleanSince = 0;
  private probed = -1; private probedAt = -Infinity;
  private lockUntil: number[]; private wait: number[];
  private test30: { from: number; at: number } | null = null; private next30 = 0; private wait30: number = PACE.backoff;
  /** Frames drawn and frames that arrived late, since the start; for the diagnostics. */
  drawn = 0; late = 0;

  constructor(maxRatio: number, private fixed: Partial<Level> | null = null) {
    this.levels = ladder(maxRatio);
    this.lockUntil = this.levels.map(() => 0); this.wait = this.levels.map(() => PACE.backoff);
  }
  get level(): number { return this.i; }
  /** The last level that still draws every frame. */
  private get floor(): number { return this.levels.filter(l => l.every === 1).length - 1; }
  get ratio(): number { return this.fixed?.ratio ?? this.levels[this.i].ratio; }
  get every(): 1 | 2 { return this.fixed?.every ?? this.levels[this.i].every; }
  /** The display's frame interval, as measured. */
  get vsync(): number {
    if (this.raws.length < 10) return 1000 / 60;
    const s = [...this.raws].sort((a, b) => a - b);
    return Math.max(6, Math.min(40, s[Math.floor(s.length * 0.2)]));
  }

  /** Called on every animation frame. True when this one should be drawn. */
  frame(now: number): boolean {
    if (Number.isNaN(this.lastT)) { this.lastT = this.lastDraw = now; this.quiet(now, PACE.warmUp); this.drawn++; return true; }
    const raw = now - this.lastT; this.lastT = now;
    if (raw > 1000) { this.lastDraw = now; this.quiet(now, PACE.settle); this.drawn++; return true; }  // back from a hidden tab
    // at half rate, only an interval after a frame that was not drawn shows the display's own rhythm
    if (this.every === 1 || this.skipped) { this.raws.push(raw); if (this.raws.length > 120) this.raws.shift(); }
    const v = this.vsync;
    this.skipped = this.every === 2 && now - this.lastDraw < v * 1.6;
    if (this.skipped) return false;
    const gap = now - this.lastDraw; this.lastDraw = now; this.drawn++;
    const miss = gap > v * this.every * 1.5 || gap > 55;                               // no display is slower than 18 Hz: past that it is us
    if (miss) this.late++;
    if (now < this.quietUntil || this.fixed) return true;

    this.judged.push({ t: now, miss });
    while (this.judged.length && this.judged[0].t < now - 2000) this.judged.shift();
    if (miss) this.cleanSince = now;
    const span = now - this.judged[0].t, rate = this.judged.filter(j => j.miss).length / this.judged.length;
    const steady30 = v >= 25 && v < 40 && this.every === 1;
    if (this.test30 && span >= PACE.window) {                                       // did the lowest sharp level bring 60 back?
      const t = this.test30; this.test30 = null;
      if (steady30) { this.i = t.from; this.next30 = now + this.wait30; this.wait30 = Math.min(PACE.backoffMax, this.wait30 * 2); this.quiet(now, PACE.settle); }
      return true;
    }
    if (steady30 && span >= PACE.window && this.probed === this.i && now - this.probedAt < PACE.probe + PACE.window) this.down(now);   // a step up that halved the rate
    else if (steady30 && span >= PACE.window && now >= this.next30 && this.i < this.floor) {
      this.test30 = { from: this.i, at: now }; this.i = this.floor; this.probed = -1; this.quiet(now, PACE.settle);
    } else if (span >= PACE.window && rate > PACE.missOver && this.i < this.levels.length - 1) this.down(now);
    else if (this.i > 0 && now - this.cleanSince >= PACE.upAfter && now >= this.lockUntil[this.i - 1]) this.up(now);
    return true;
  }
  /** Nothing is being drawn for a while (a document is open): do not count the gap against the next frame. */
  hold(now: number): void { this.lastT = this.lastDraw = now; this.quiet(now, PACE.settle); }

  private down(now: number): void {
    if (this.probed === this.i && now - this.probedAt < PACE.probe) {          // the level we just tried cannot be held
      this.lockUntil[this.i] = now + this.wait[this.i]; this.wait[this.i] = Math.min(PACE.backoffMax, this.wait[this.i] * 2);
    }
    this.probed = -1; this.i++; this.quiet(now, PACE.settle);
  }
  private up(now: number): void { this.i--; this.probed = this.i; this.probedAt = now; this.quiet(now, PACE.settle); }
  private quiet(now: number, ms: number): void { this.quietUntil = now + ms; this.cleanSince = now + ms; this.judged = []; this.raws = []; }
}
