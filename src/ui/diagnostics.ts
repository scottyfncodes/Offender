// Development diagnostics, off unless asked for: add ?perf to the address.
// A small panel of what the frame loop is doing, a running per-minute record for long sessions, and a
// button that copies a report to paste into a playtest note. Nothing here changes the game.
//
// For tests on a real phone, three switches go with it:
//   ?perf&ratio=1.5   pin the pixel ratio (the pacer stops adapting)
//   ?perf&fps=30      draw every other frame
//   ?perf&lens=0      hide the CSS vignette and grain over the picture
export interface PerfSource {
  ratio: number; every: number; level: number; levels: number; vsync: number;
  width: number; height: number; draws: number; triangles: number; programs: number; geometries: number; textures: number;
  shadowShare: number; gpu: string; drawn: number; late: number;
}
export interface PerfOptions { ratio?: number; every?: 1 | 2; lens: boolean; }

export function perfOptions(search: string): PerfOptions | null {
  const q = new URLSearchParams(search);
  if (!q.has('perf')) return null;
  const r = Number(q.get('ratio')), f = q.get('fps');
  return { ratio: r >= 0.5 && r <= 3 ? r : undefined, every: f === '30' ? 2 : undefined, lens: q.get('lens') !== '0' };
}

const pct = (a: number[], p: number) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const f1 = (n: number) => n.toFixed(1);

export class Diagnostics {
  private el = document.createElement('div'); private text = document.createElement('pre');
  private gaps: number[] = []; private js: number[] = []; private lastDraw = 0; private since = performance.now();
  private minute: number[] = []; private minuteStart = performance.now(); private minuteFrames = 0; private paintAt = 0;
  private worst = 0; private long = 0;

  constructor(private read: () => PerfSource, private opts: PerfOptions) {
    this.el.className = 'perf';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Copy report';
    b.addEventListener('click', () => void this.copy(b));
    this.el.append(this.text, b);
    document.getElementById('game')!.append(this.el);
    if (!opts.lens) document.querySelector<HTMLElement>('.lens')?.style.setProperty('display', 'none');
  }

  /** Every animation frame: when it began, how long the game's own work took, and whether it drew. */
  frame(now: number, jsMs: number, drew: boolean): void {
    if (drew) {
      if (this.lastDraw) { const g = now - this.lastDraw; this.gaps.push(g); if (g > this.worst) this.worst = g; if (g > 50) this.long++; }
      this.lastDraw = now; this.js.push(jsMs); this.minuteFrames++;
      if (this.gaps.length > 300) this.gaps.shift(); if (this.js.length > 300) this.js.shift();
    }
    if (now - this.minuteStart >= 60000) { this.minute.push(Math.round(this.minuteFrames / ((now - this.minuteStart) / 1000))); this.minuteStart = now; this.minuteFrames = 0; }
    if (now > this.paintAt) { this.paintAt = now + 500; this.text.textContent = this.lines().join('\n'); }   // twice a second: the panel must not cost what it measures
  }
  /** After a pause in drawing (a document was open), the gap is not a slow frame. */
  hold(): void { this.lastDraw = 0; }

  report(): Record<string, unknown> {
    const s = this.read(), mean = this.gaps.reduce((a, b) => a + b, 0) / Math.max(1, this.gaps.length);
    return {
      fps: +(1000 / Math.max(1, mean)).toFixed(1), frameMs: { p50: +f1(pct(this.gaps, 0.5)), p95: +f1(pct(this.gaps, 0.95)), worst: +f1(this.worst) },
      lateShare: +(s.late / Math.max(1, s.drawn)).toFixed(3), longFrames: this.long, jsMs: { mean: +f1(this.js.reduce((a, b) => a + b, 0) / Math.max(1, this.js.length)), p95: +f1(pct(this.js, 0.95)) },
      vsyncMs: +f1(s.vsync), ratio: s.ratio, every: s.every, level: `${s.level + 1}/${s.levels}`, buffer: `${s.width}x${s.height}`,
      drawCalls: s.draws, triangles: s.triangles, shadowRedrawn: +s.shadowShare.toFixed(2), programs: s.programs, geometries: s.geometries, textures: s.textures,
      gpu: s.gpu, fpsPerMinute: this.minute, sessionMin: +((performance.now() - this.since) / 60000).toFixed(1),
      pinned: { ratio: this.opts.ratio ?? null, fps30: this.opts.every === 2, lens: this.opts.lens }, screen: `${screen.width}x${screen.height}@${devicePixelRatio}`, ua: navigator.userAgent,
    };
  }
  private lines(): string[] {
    const r = this.report() as any;
    return [
      `${r.fps} fps · vsync ${r.vsyncMs} ms · ${r.every === 2 ? 'half rate' : 'full rate'}`,
      `frame p50 ${r.frameMs.p50} · p95 ${r.frameMs.p95} · worst ${r.frameMs.worst}`,
      `late ${(r.lateShare * 100).toFixed(1)}% · over 50 ms ${r.longFrames}`,
      `js ${r.jsMs.mean} ms · p95 ${r.jsMs.p95}`,
      `ratio ${r.ratio} · ${r.buffer} · level ${r.level}`,
      `draws ${r.drawCalls} · tris ${Math.round(r.triangles / 1000)}k · shadow ${Math.round(r.shadowRedrawn * 100)}%`,
      `prog ${r.programs} · geo ${r.geometries} · tex ${r.textures}`,
      `${r.gpu}`,
      `${r.sessionMin} min · per minute ${r.fpsPerMinute.join(' ') || '…'}`,
    ];
  }
  private async copy(b: HTMLButtonElement): Promise<void> {
    const text = JSON.stringify(this.report(), null, 1);
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); b.textContent = ok ? 'Copied' : 'Could not copy'; }
    setTimeout(() => { b.textContent = 'Copy report'; }, 1600);
  }
}
