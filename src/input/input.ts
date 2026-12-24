// Every device is only a way of saying: go that way, run, throw, do the thing.
// Touch: a stick under the left thumb wherever it lands, buttons under the right. Keys: WASD or arrows, Shift, Space, E.
export class Input {
  x = 0; y = 0; run = false; aiming = false;
  onAct: () => void = () => {}; onBack: () => void = () => {}; onToss: () => void = () => {};
  onStick: (active: boolean, ox: number, oy: number, dx: number, dy: number) => void = () => {};
  enabled = false;
  private keys = new Set<string>(); private runBtn = false; private pointer: number | null = null; private ox = 0; private oy = 0; private sx = 0; private sy = 0; private readonly R = 50;

  constructor(surface: HTMLElement, run: HTMLElement, toss: HTMLElement) {
    addEventListener('keydown', e => {
      if (e.repeat) return; const k = e.key.toLowerCase(), onButton = (e.target as HTMLElement)?.closest?.('button');
      if (k === 'escape') { this.onBack(); return; } if (!this.enabled) return;
      if (k === 'e' || (k === 'enter' && !onButton)) { e.preventDefault(); this.onAct(); return; }
      if (k === ' ') { e.preventDefault(); this.aiming = true; return; }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { e.preventDefault(); this.keys.add(k); }
    });
    addEventListener('keyup', e => { const k = e.key.toLowerCase(); this.keys.delete(k); if (k === ' ' && this.aiming) { this.aiming = false; if (this.enabled) this.onToss(); } });
    addEventListener('blur', () => this.clear());
    surface.addEventListener('pointerdown', e => { if (this.pointer !== null || !this.enabled) return; this.pointer = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; this.sx = this.sy = 0; try { surface.setPointerCapture(e.pointerId); } catch { /* not all pointers can be captured */ } this.onStick(true, this.ox, this.oy, 0, 0); e.preventDefault(); });
    surface.addEventListener('pointermove', e => {
      if (e.pointerId !== this.pointer) return; let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const d = Math.hypot(dx, dy);
      if (d > this.R) { this.ox += dx * (1 - this.R / d); this.oy += dy * (1 - this.R / d); dx *= this.R / d; dy *= this.R / d; }      // the stick follows a thumb that wanders
      const m = Math.hypot(dx, dy) / this.R, g = m < 0.16 ? 0 : Math.min(1, (m - 0.16) / 0.5) / (m || 1); this.sx = dx / this.R * g; this.sy = dy / this.R * g; this.onStick(true, this.ox, this.oy, dx, dy);
    });
    const up = (e: PointerEvent) => { if (e.pointerId === this.pointer) this.release(); }; surface.addEventListener('pointerup', up); surface.addEventListener('pointercancel', up);
    const hold = (el: HTMLElement, down: () => void, off: (ok: boolean) => void) => { let id: number | null = null; el.addEventListener('pointerdown', e => { if (!this.enabled) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* as above */ } down(); e.preventDefault(); }); el.addEventListener('pointerup', e => { if (e.pointerId === id) { id = null; off(true); } }); el.addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; off(false); } }); };
    hold(run, () => { this.runBtn = true; }, () => { this.runBtn = false; }); hold(toss, () => { this.aiming = true; }, ok => { const was = this.aiming; this.aiming = false; if (was && ok && this.enabled) this.onToss(); });
    for (const el of [surface, run, toss]) el.addEventListener('contextmenu', e => e.preventDefault());
  }
  private release(): void { this.pointer = null; this.sx = this.sy = 0; this.onStick(false, 0, 0, 0, 0); }
  poll(): void {
    if (!this.enabled) { this.x = this.y = 0; this.run = false; return; } const k = this.keys;
    let x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0), y = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
    if (x || y) { const l = Math.hypot(x, y); x /= l; y /= l; } else { x = this.sx; y = this.sy; } this.x = x; this.y = y; this.run = this.runBtn || k.has('shift');
  }
  clear(): void { this.keys.clear(); this.runBtn = false; this.aiming = false; this.release(); }
}
