// Every device is only a way of saying: go that way, or do the thing.
// Touch: a stick that appears under the thumb wherever it lands. Keyboard: WASD or arrows, E or Space.
export class Input {
  /** Wanted direction on the screen: x right, y up, length 0..1. */
  x = 0; y = 0;
  onAct: () => void = () => {};
  onBack: () => void = () => {};
  onStick: (active: boolean, ox: number, oy: number, dx: number, dy: number) => void = () => {};
  enabled = true;
  private keys = new Set<string>();
  private pointer: number | null = null; private ox = 0; private oy = 0; private sx = 0; private sy = 0;
  private readonly R = 52;               // px of travel for full speed

  constructor(surface: HTMLElement) {
    addEventListener('keydown', e => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      const onButton = (e.target as HTMLElement)?.tagName === 'BUTTON';
      if (k === 'e') { e.preventDefault(); this.onAct(); return; }                       // E always acts, whatever has the focus
      if (k === ' ' || k === 'enter') { if (!onButton) { e.preventDefault(); this.onAct(); } return; }   // a focused button answers these itself
      if (k === 'escape') { this.onBack(); return; }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); this.keys.add(k); }
    });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => { this.keys.clear(); this.release(); });
    surface.addEventListener('pointerdown', e => {
      if (this.pointer !== null || !this.enabled) return;
      this.pointer = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; this.sx = this.sy = 0;
      try { surface.setPointerCapture(e.pointerId); } catch { /* not all pointers can be captured */ }
      this.onStick(true, this.ox, this.oy, 0, 0); e.preventDefault();
    });
    surface.addEventListener('pointermove', e => {
      if (e.pointerId !== this.pointer) return;
      let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const d = Math.hypot(dx, dy);
      if (d > this.R) {                                            // the stick follows a thumb that wanders
        this.ox += dx * (1 - this.R / d); this.oy += dy * (1 - this.R / d); dx *= this.R / d; dy *= this.R / d;
      }
      const m = Math.hypot(dx, dy) / this.R, dead = 0.14;
      const g = m < dead ? 0 : (m - dead) / (1 - dead) / (m || 1);
      this.sx = dx / this.R * g; this.sy = -dy / this.R * g;
      this.onStick(true, this.ox, this.oy, dx, dy);
    });
    const up = (e: PointerEvent) => { if (e.pointerId === this.pointer) this.release(); };
    surface.addEventListener('pointerup', up); surface.addEventListener('pointercancel', up);
    surface.addEventListener('contextmenu', e => e.preventDefault());
  }
  private release(): void { this.pointer = null; this.sx = this.sy = 0; this.onStick(false, 0, 0, 0, 0); }

  poll(): void {
    if (!this.enabled) { this.x = this.y = 0; return; }
    const k = this.keys;
    let x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    let y = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    if (x || y) { const l = Math.hypot(x, y); x /= l; y /= l; } else { x = this.sx; y = this.sy; }
    this.x = x; this.y = y;
  }
  clear(): void { this.keys.clear(); this.release(); }
}
