// One room, one night. Everything that decides whether he is seen, heard, caught or gone happens here.
// Deterministic: the same seed and the same inputs give the same room. No pictures, no sound, no browser.
import { RoomDef, Way } from '../content/rooms';
import { Kit } from '../content/tricks';
import { Rng, rng } from '../core/rng';
import { Grid, Cell, Pt, parse, at, solid, sees, route, clearWalk, resolve, mid, cellOf } from './grid';

export const STEP = 1 / 60;
export const RADIUS = 0.26;
export const VIEW = { half: 0.56, range: 5.2, chaseHalf: 0.95, chaseRange: 7.5, height: 1 } as const;
/** How he turns. Accepted on a phone on 2026-11-30: keep it. */
const TURN = { ease: 15, max: 13 } as const;
/** How much of his speed he keeps while still turning by `e` radians: all of it straight on, most at 45 degrees, none past 135. */
const stride = (e: number): number => { const t = Math.max(0, Math.min(1, (Math.cos(e) + 0.6) / 1.45)); return t * t * (3 - 2 * t); };
const GUARD = { walk: 1.2, look: 1.75, chase: 3.05, grab: 0.62 } as const;
const wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };

export type GuardMode = 'patrol' | 'look' | 'chase' | 'search' | 'back' | 'down' | 'dazed' | 'desk';
export interface Guard {
  id: number; x: number; z: number; yaw: number; mode: GuardMode; notice: number; seeing: boolean; key: boolean; desk: boolean; awake: boolean; speed: number;
  path: Cell[]; goal: Pt | null; timer: number; lost: number; wp: number; route: Way[]; think: number; huh: boolean; baseYaw: number;
}
export interface Cam { x: number; z: number; face: number; sweep: number; period: number; yaw: number; notice: number; seeing: boolean; range: number; }
export interface Beam { x: number; z: number; r: number; path: Pt[]; seg: number; speed: number; notice: number; seeing: boolean; }
export interface Item { id: number; kind: 'n' | 'N' | 'm' | 'k'; x: number; z: number; gone: boolean; }
export interface Dog { x: number; z: number; awake: number; }
export interface Puddle { x: number; z: number; r: number; }                        // marbles on the floor
export interface Throw { x0: number; z0: number; x1: number; z1: number; t: number; dur: number; }

export type Ev =
  | { t: 'pick'; kind: Item['kind']; x: number; z: number; id: number; worth: number }
  | { t: 'noise'; x: number; z: number; r: number; why: 'step' | 'marbles' | 'dig' | 'dog' | 'fuse' | 'winch' }
  | { t: 'step'; run: boolean; loose: boolean }
  | { t: 'huh'; g: number } | { t: 'spotted'; g: number } | { t: 'lost'; g: number } | { t: 'shrug'; g: number } | { t: 'slip'; g: number }
  | { t: 'camera' } | { t: 'beam' } | { t: 'blindeye' }
  | { t: 'hide'; on: boolean } | { t: 'hatch'; x: number; z: number } | { t: 'dug'; c: number; r: number } | { t: 'digging' }
  | { t: 'pinched'; g: number } | { t: 'unlocked' } | { t: 'dark'; on: boolean } | { t: 'winch' } | { t: 'open' }
  | { t: 'throw' } | { t: 'land'; x: number; z: number } | { t: 'bark'; x: number; z: number }
  | { t: 'excuse'; g: number } | { t: 'caught'; g: number } | { t: 'out' };

export interface Intent { x: number; z: number; run: boolean; act: boolean; toss: boolean; }
export type ActKind = 'pinch' | 'hide' | 'leave' | 'hatch' | 'dig' | 'fuse' | 'winch';
export interface Reach { kind: ActKind; x: number; z: number; id: number; }
export interface RoomStats { time: number; spotted: number; noodles: number; noodlesAll: number; excuses: number; pinched: number; slips: number; hides: number; digs: number; }

export class Room {
  readonly g: Grid; private r: Rng;
  me = { x: 0, z: 0, vx: 0, vz: 0, yaw: Math.PI, wind: 1, winded: false, running: false, hidden: null as Cell | null, cover: false, still: 0, basket: false, safe: 0, dig: null as { c: number; r: number; t: number } | null, crawl: null as { to: Pt; t: number } | null, stride: 0, key: false };
  guards: Guard[] = []; cams: Cam[] = []; beams: Beam[] = []; items: Item[] = []; dogs: Dog[] = []; puddles: Puddle[] = []; throws: Throw[] = [];
  dark = 0; winch = -1; t = 0; slow = 0; state: 'on' | 'caught' | 'out' = 'on'; caughtBy = -1;
  excuses: number; marbles: number; events: Ev[] = []; private lookedAway: boolean;
  stats: RoomStats = { time: 0, spotted: 0, noodles: 0, noodlesAll: 0, excuses: 0, pinched: 0, slips: 0, hides: 0, digs: 0 };
  /** For the solver: guards behave as if he is not there. */
  ghost = false;

  constructor(readonly def: RoomDef, readonly mirror: boolean, seed: number, readonly kit: Kit, readonly level: number, excuses: number, marbles: number) {
    this.g = parse(def, mirror); this.r = rng(seed); this.excuses = excuses; this.marbles = marbles; this.lookedAway = !kit.firstLook;
    const s = mid(this.g.start); this.me.x = s.x; this.me.z = s.z;
    const W = this.g.w, fc = (c: number) => mirror ? W - 1 - c : c, fa = (deg: number) => (mirror ? -deg : deg) * Math.PI / 180, speed = 1 + 0.045 * level;
    def.guards.forEach((d, id) => {
      const route = d.route.map(([c, r, w, f]) => [fc(c), r, w ?? 0, f === undefined ? undefined : fa(f)] as unknown as Way), p = mid([route[0][0], route[0][1]]);
      const next = route[1 % route.length], yaw = d.desk ? route[0][3] ?? 0 : Math.atan2(next[0] - route[0][0], next[1] - route[0][1]);
      this.guards.push({ id, x: p.x, z: p.z, yaw, baseYaw: yaw, mode: d.desk ? 'desk' : 'patrol', notice: 0, seeing: false, key: !!d.key, desk: !!d.desk, awake: true, speed, path: [], goal: null, timer: d.desk ? d.desk[0] : 0, lost: 0, wp: 0, route, think: 0, huh: false });
    });
    for (const c of def.cams ?? []) { const x0 = fc(c.at[0]) + 0.5, z0 = c.at[1] + 0.5, f = fa(c.face); this.cams.push({ x: x0 + Math.sin(f) * 0.56, z: z0 + Math.cos(f) * 0.56, face: f, sweep: c.sweep * Math.PI / 180, period: c.period, yaw: f, notice: 0, seeing: false, range: 6 }); }
    for (const b of def.beams ?? []) { const path = b.path.map(([c, r]) => mid([fc(c), r])); this.beams.push({ x: path[0].x, z: path[0].z, r: 1.15, path, seg: 0, speed: b.speed * speed, notice: 0, seeing: false }); }
    let n = 0;
    for (let r = 0; r < this.g.h; r++) for (let c = 0; c < W; c++) {
      const ch = this.g.cells[r][c], p = mid([c, r]);
      if (ch === 'n' || ch === 'N' || ch === 'm' || ch === 'k') { this.items.push({ id: n++, kind: ch, x: p.x, z: p.z, gone: false }); if (ch !== 'm' && ch !== 'k') this.stats.noodlesAll += ch === 'N' ? 8 : 1; }
      else if (ch === 'd') this.dogs.push({ x: p.x, z: p.z, awake: 0 });
    }
  }

  get exitOpen(): boolean { return this.def.need === 'none' || (this.def.need === 'key' ? this.me.key : this.winch === 0); }
  /** 0 calm, 1 somebody is wondering, 2 somebody is running. */
  get heat(): 0 | 1 | 2 { let h: 0 | 1 | 2 = this.winch > 0 ? 2 : 0; for (const g of this.guards) { if (g.mode === 'chase') return 2; if (g.mode === 'look' || g.mode === 'search' || g.notice > 0.3) h = h === 2 ? 2 : 1; } return h; }
  private emit(e: Ev): void { this.events.push(e); }
  drain(): Ev[] { const e = this.events; this.events = []; return e; }

  // ------------------------------------------------------------------ what he could do from where he stands
  reach(): Reach | null {
    const m = this.me; if (this.state !== 'on' || m.crawl) return null;
    if (m.hidden) return { kind: 'leave', x: m.hidden[0] + 0.5, z: m.hidden[1] + 0.5, id: 0 };
    let best: Reach | null = null, bd = Infinity;
    for (const g of this.guards) if (g.key && (g.mode === 'patrol' || g.mode === 'back' || g.mode === 'down' || g.mode === 'dazed' || g.mode === 'desk' || g.mode === 'look')) {
      const dx = m.x - g.x, dz = m.z - g.z, d = Math.hypot(dx, dz), behind = Math.abs(wrap(Math.atan2(dx, dz) - g.yaw)) > 1.5;
      if (d < this.kit.pinch && (behind || this.kit.anySide || g.mode === 'down' || g.mode === 'dazed')) return { kind: 'pinch', x: g.x, z: g.z, id: g.id };
    }
    const c0 = Math.floor(m.x), r0 = Math.floor(m.z);
    for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
      const ch = at(this.g, c, r), kind: ActKind | null = ch === 'L' ? 'hide' : ch === 'W' ? 'dig' : ch === 'v' ? 'hatch' : ch === 'P' && this.dark <= 0 ? 'fuse' : ch === 'G' && this.winch < 0 ? 'winch' : null;
      if (!kind) continue;
      const qx = Math.max(c, Math.min(m.x, c + 1)), qz = Math.max(r, Math.min(m.z, r + 1)), d = kind === 'hatch' ? Math.hypot(m.x - c - 0.5, m.z - r - 0.5) - 0.2 : Math.hypot(m.x - qx, m.z - qz);
      if (d < 0.5 && d < bd) { bd = d; best = { kind, x: c + 0.5, z: r + 0.5, id: r * this.g.w + c }; }
    }
    return best;
  }
  private act(): void {
    const m = this.me, a = this.reach(); if (!a || m.dig) return;
    const c = Math.floor(a.x), r = Math.floor(a.z);
    if (a.kind === 'pinch') { const g = this.guards[a.id]; g.key = false; m.key = true; this.stats.pinched++; this.emit({ t: 'pinched', g: g.id }); this.emit({ t: 'unlocked' }); }
    else if (a.kind === 'hide') {
      const watched = this.guards.find(g => g.mode === 'chase' && g.lost < 0.35 && Math.hypot(g.x - m.x, g.z - m.z) < 4.5);
      m.hidden = [c, r]; m.x = a.x; m.z = a.z; m.vx = m.vz = 0; this.stats.hides++; this.emit({ t: 'hide', on: true });
      if (watched) { m.safe = 0; this.leave(); this.grab(watched); }                     // nobody is fooled if they watched him get in
    }
    else if (a.kind === 'leave') this.leave();
    else if (a.kind === 'dig') { m.dig = { c, r, t: 0 }; this.emit({ t: 'digging' }); }
    else if (a.kind === 'hatch') {
      for (let rr = 0; rr < this.g.h; rr++) for (let cc = 0; cc < this.g.w; cc++) if (at(this.g, cc, rr) === 'v' && (cc !== c || rr !== r)) { m.crawl = { to: mid([cc, rr]), t: 0.9 }; this.emit({ t: 'hatch', x: a.x, z: a.z }); return; }
    }
    else if (a.kind === 'fuse') {
      this.dark = 14; this.emit({ t: 'dark', on: true }); let near: Guard | null = null, nd = Infinity;
      for (const g of this.guards) if (!g.desk) { const d = Math.hypot(g.x - a.x, g.z - a.z); if (d < nd) { nd = d; near = g; } }
      if (near) this.send(near, { x: m.x, z: m.z });
    }
    else { this.winch = 11; this.emit({ t: 'winch' }); this.noise(a.x, a.z, 30, 'winch'); }
  }
  private leave(): void {
    const m = this.me; if (!m.hidden) return; const [c, r] = m.hidden;
    for (const [dc, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!solid(this.g, c + dc, r + dr)) { m.x = c + 0.5 + dc * 0.78; m.z = r + 0.5 + dr * 0.78; m.yaw = Math.atan2(dc, dr); break; }
    m.hidden = null; this.emit({ t: 'hide', on: false });
  }

  // ------------------------------------------------------------------ noise
  private noise(x: number, z: number, r: number, why: Extract<Ev, { t: 'noise' }>['why']): void {
    if (r < 0.4) return; this.emit({ t: 'noise', x, z, r, why });
    for (const g of this.guards) {
      if (g.mode === 'chase' || g.mode === 'down' || g.mode === 'dazed') continue;
      const d = Math.hypot(g.x - x, g.z - z); if (d > r * (sees(this.g, g.x, g.z, x, z) ? 1 : 0.7)) continue;
      if (g.desk) { g.awake = true; g.timer = Math.max(g.timer, 2); g.baseYaw = g.route[0][3] ?? 0; continue; }        // he looks up. He does not get up
      this.send(g, { x, z });
    }
    for (const d of this.dogs) if (why !== 'dog' && !this.kit.dogs && d.awake <= 0 && Math.hypot(d.x - x, d.z - z) < r * 1.35) this.wake(d);
  }
  private wake(d: Dog): void { d.awake = 4; this.emit({ t: 'bark', x: d.x, z: d.z }); this.noise(d.x, d.z, 9, 'dog'); }
  private send(g: Guard, p: Pt): void {
    if (g.mode === 'patrol' || g.mode === 'back') { g.timer = 0.45; this.emit({ t: 'huh', g: g.id }); }
    g.mode = 'look'; g.goal = this.stand(p); g.path = route(this.g, cellOf(g.x, g.z), cellOf(g.goal.x, g.goal.z));
  }
  /** The nearest square to p that can be stood on. */
  private stand(p: Pt): Pt {
    const [c, r] = cellOf(p.x, p.z); if (!solid(this.g, c, r)) return { x: p.x, z: p.z };
    let best: Pt = mid(this.g.start), bd = Infinity;
    for (let rr = r - 2; rr <= r + 2; rr++) for (let cc = c - 2; cc <= c + 2; cc++) if (!solid(this.g, cc, rr)) { const q = mid([cc, rr]), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
    return best;
  }

  // ------------------------------------------------------------------ being seen
  private exposed(): boolean { const m = this.me; return !this.ghost && !m.hidden && !m.crawl && m.safe <= 0 && !m.basket; }
  /** Would a guard at this place, facing this way, see the point? Shared with the solver. */
  looksAt(gx: number, gz: number, yaw: number, half: number, range: number, x: number, z: number, cover: boolean): number {
    const dx = x - gx, dz = z - gz, d = Math.hypot(dx, dz); if (d > (cover ? 1.15 : range)) return -1;
    if (d > 0.45 && Math.abs(wrap(Math.atan2(dx, dz) - yaw)) > half) return -1;
    return sees(this.g, gx, gz, x, z) ? d : -1;
  }
  viewOf(g: Guard): { half: number; range: number } | null {
    if (g.mode === 'down' || g.mode === 'dazed' || (g.desk && !g.awake)) return null;
    const c = g.mode === 'chase', dim = this.dark > 0 ? 0.6 : 1;
    return { half: g.desk ? 0.8 : c ? VIEW.chaseHalf : VIEW.half, range: (g.desk ? 8 : c ? VIEW.chaseRange : VIEW.range + 0.12 * this.level) * dim };
  }

  private grab(g: Guard): void {
    if (this.me.safe > 0 || this.state !== 'on') return;
    if (this.excuses > 0) {
      this.excuses--; this.stats.excuses++; this.me.safe = 3; this.me.dig = null; this.me.wind = 1; this.me.winded = false; this.emit({ t: 'excuse', g: g.id });
      for (const o of this.guards) { if (o === g || Math.hypot(o.x - g.x, o.z - g.z) < 4) { o.mode = 'dazed'; o.timer = 3; } else if (o.mode === 'chase' || o.mode === 'look' || o.mode === 'search') this.goBack(o); o.notice = 0; o.path = o.mode === 'dazed' ? [] : o.path; }
    } else { this.state = 'caught'; this.caughtBy = g.id; this.emit({ t: 'caught', g: g.id }); }
  }
  private spot(g: Guard): void {
    if (g.mode === 'chase') return;
    if (!this.lookedAway) { this.lookedAway = true; g.notice = 0; this.me.safe = Math.max(this.me.safe, 1.8); this.emit({ t: 'blindeye' }); return; }
    g.mode = 'chase'; g.lost = 0; g.think = 0; g.notice = 1; g.timer = 0.32; this.stats.spotted++; this.emit({ t: 'spotted', g: g.id });
    if (this.kit.slowmo && this.stats.spotted === 1) this.slow = this.kit.slowmo;
    for (const o of this.guards) if (o !== g && !o.desk && (o.mode === 'patrol' || o.mode === 'back') && Math.hypot(o.x - g.x, o.z - g.z) < 6.5) this.send(o, { x: this.me.x, z: this.me.z });
  }
  /** A machine has seen him: whoever is nearest comes to look, at a run. */
  private alarm(kind: 'camera' | 'beam'): void {
    if (!this.lookedAway) { this.lookedAway = true; this.me.safe = Math.max(this.me.safe, 1.8); this.emit({ t: 'blindeye' }); return; }
    this.emit({ t: kind }); this.stats.spotted++;
    const near = this.guards.filter(g => !g.desk && g.mode !== 'down' && g.mode !== 'dazed').sort((a, b) => Math.hypot(a.x - this.me.x, a.z - this.me.z) - Math.hypot(b.x - this.me.x, b.z - this.me.z));
    near.slice(0, 2).forEach((g, i) => { if (i === 0 && g.mode !== 'chase') { g.mode = 'chase'; g.lost = 0; g.think = 0; g.timer = 0.32; g.goal = { x: this.me.x, z: this.me.z }; g.path = []; } else if (g.mode !== 'chase') this.send(g, { x: this.me.x, z: this.me.z }); });
  }

  // ------------------------------------------------------------------ guards
  private goBack(g: Guard): void { g.mode = 'back'; g.notice = 0; g.huh = false; const w = g.route[g.wp]; g.path = route(this.g, cellOf(g.x, g.z), [w[0], w[1]]); g.goal = mid([w[0], w[1]]); }
  private face(g: Guard, want: number, rate: number, dt: number): number { const d = wrap(want - g.yaw), s = rate * dt; g.yaw = wrap(g.yaw + (Math.abs(d) < s ? d : Math.sign(d) * s)); return Math.abs(d); }
  /** Walks along g.path to g.goal. Returns true on arrival. */
  private walk(g: Guard, speed: number, turn: number, dt: number): boolean {
    let to: Pt | null = g.path.length ? mid(g.path[0]) : g.goal; if (!to) return true;
    if (g.path.length <= 1 && g.goal) { if (g.path.length && Math.hypot(to.x - g.x, to.z - g.z) < 0.5 && clearWalk(this.g, g, g.goal, 0.2)) { g.path = []; to = g.goal; } }
    const dx = to.x - g.x, dz = to.z - g.z, d = Math.hypot(dx, dz);
    if (d < 0.04) { if (g.path.length) { g.path.shift(); return !g.path.length && !g.goal; } return true; }
    const off = this.face(g, Math.atan2(dx, dz), turn, dt), k = off > 0.9 ? 0.08 : off > 0.35 ? 0.45 : 1, s = Math.min(d, speed * k * dt);
    g.x += dx / d * s; g.z += dz / d * s; return false;
  }
  private guard(g: Guard, dt: number): void {
    const m = this.me;
    if (g.mode === 'down' || g.mode === 'dazed') { g.timer -= dt; g.notice = 0; g.seeing = false; if (g.timer <= 0) { if (g.desk) { g.mode = 'desk'; g.awake = true; g.timer = 2; } else { this.goBack(g); this.emit({ t: 'shrug', g: g.id }); } } return; }

    // seeing
    const v = this.viewOf(g); let d = -1;
    if (v && this.exposed()) d = this.looksAt(g.x, g.z, g.yaw, v.half, v.range, m.x, m.z, m.cover && !m.running);
    g.seeing = d >= 0;
    if (g.mode === 'chase') { g.notice = 1; if (g.seeing) { g.lost = 0; g.goal = { x: m.x, z: m.z }; } else g.lost += dt; }
    else if (g.seeing) {
      const k = Math.max(0, Math.min(1, (d - 1.2) / 4)), rate = 1 / (0.22 + 0.95 * k);
      g.notice += rate * this.kit.notice * (m.running ? 1.35 : 1) * (g.mode === 'look' || g.mode === 'search' ? 1.4 : 1) * (this.dark > 0 ? 0.7 : 1) * dt;
      if (g.notice >= 1) { if (g.desk) { g.notice = 0.4; this.stats.spotted++; this.emit({ t: 'spotted', g: g.id }); g.desk = false; g.mode = 'chase'; g.lost = 0; g.timer = 0.32; if (!this.lookedAway) { this.lookedAway = true; g.desk = true; g.mode = 'desk'; this.stats.spotted--; this.me.safe = 1.8; g.notice = 0; this.emit({ t: 'blindeye' }); } } else this.spot(g); }
      else if (g.notice > 0.45 && !g.huh) { g.huh = true; this.emit({ t: 'huh', g: g.id }); }
    } else { g.notice = Math.max(0, g.notice - 0.45 * dt); if (g.notice < 0.15) g.huh = false; }

    // touching: walk into a guard and even Norman gets noticed
    const touch = Math.hypot(m.x - g.x, m.z - g.z);
    if (this.exposed() && touch < GUARD.grab) { if (g.mode === 'chase') { this.grab(g); return; } if (touch < 0.46 && !g.desk) { this.spot(g); } }

    // marbles
    if (!g.desk) for (let i = 0; i < this.puddles.length; i++) { const p = this.puddles[i]; if (Math.hypot(g.x - p.x, g.z - p.z) < p.r) { this.puddles.splice(i, 1); g.mode = 'down'; g.timer = this.kit.slip; this.stats.slips++; this.emit({ t: 'slip', g: g.id }); return; } }

    switch (g.mode) {
      case 'desk': {
        g.timer -= dt; const def = this.def.guards[g.id].desk!; if (g.timer <= 0) { g.awake = !g.awake; g.timer = g.awake ? def[0] : def[1]; }
        const want = (g.route[0][3] ?? 0) + (g.awake ? Math.sin(this.t * 0.9) * 0.35 : 0); this.face(g, g.seeing ? Math.atan2(m.x - g.x, m.z - g.z) : want, 2.5, dt); break;
      }
      case 'patrol': {
        if (g.notice > 0.45 && g.seeing) { this.face(g, Math.atan2(m.x - g.x, m.z - g.z), 2.2, dt); break; }                     // stops, and has a proper look
        if (g.timer > 0) { g.timer -= dt; const w = g.route[g.wp]; this.face(g, (w[3] ?? g.baseYaw) + Math.sin(this.t * 1.7) * 0.25, 2.6, dt); if (g.timer <= 0) this.nextLeg(g); break; }
        if (!g.path.length && !g.goal) this.nextLeg(g);
        if (this.walk(g, GUARD.walk * g.speed, 3.4, dt)) { const w = g.route[g.wp]; g.goal = null; g.path = []; g.baseYaw = g.yaw; g.timer = Math.max(0.001, w[2] ?? 0); }
        break;
      }
      case 'look': {
        if (g.timer > 0) { g.timer -= dt; if (g.goal) this.face(g, Math.atan2(g.goal.x - g.x, g.goal.z - g.z), 5, dt); break; }
        if (this.walk(g, GUARD.look * g.speed, 5, dt)) { g.mode = 'search'; g.timer = 2.6; g.baseYaw = g.yaw; }
        break;
      }
      case 'search': { g.timer -= dt; this.face(g, g.baseYaw + Math.sin((2.6 - g.timer) * 2.4) * 1.5, 4, dt); if (g.timer <= 0) { this.emit({ t: 'shrug', g: g.id }); this.goBack(g); } break; }
      case 'back': { if (this.walk(g, GUARD.walk * g.speed, 3.4, dt)) { g.mode = 'patrol'; g.goal = null; g.path = []; g.timer = 0.001; g.baseYaw = g.yaw; } break; }
      case 'chase': {
        if (g.timer > 0) { g.timer -= dt; this.face(g, Math.atan2(m.x - g.x, m.z - g.z), 9, dt); break; }
        if (g.lost > 1.1 && g.lost < 1.1 + dt * 1.5) this.emit({ t: 'lost', g: g.id });
        g.think -= dt;
        if (g.lost < 0.6 && !this.me.hidden && !this.me.crawl) g.goal = { x: m.x, z: m.z };                          // he has a fair idea which way
        if (g.goal && g.think <= 0) { g.think = 0.22; const to = this.stand(g.goal); g.goal = to; g.path = clearWalk(this.g, g, to) ? [] : route(this.g, cellOf(g.x, g.z), cellOf(to.x, to.z)); }
        const there = this.walk(g, GUARD.chase * g.speed, 10, dt);
        if ((there && !g.seeing && g.lost > 0.6) || g.lost > 6) { g.mode = 'search'; g.timer = 2.6; g.baseYaw = g.yaw; g.notice = 0.3; }
        break;
      }
    }
  }
  private nextLeg(g: Guard): void { g.timer = 0; g.wp = (g.wp + 1) % g.route.length; const w = g.route[g.wp]; g.path = route(this.g, cellOf(g.x, g.z), [w[0], w[1]]); g.goal = mid([w[0], w[1]]); }

  // ------------------------------------------------------------------ one sixtieth of a second
  step(i: Intent): void {
    if (this.state !== 'on') return;
    let dt = STEP; const m = this.me, k = this.kit;
    if (this.slow > 0) { this.slow -= dt; }
    const world = this.slow > 0 ? dt * 0.35 : dt; dt = STEP;                 // when time slows, it slows for everybody else
    this.t += world; this.stats.time += dt; m.safe = Math.max(0, m.safe - dt);
    if (this.dark > 0) { this.dark -= dt; if (this.dark <= 0) { this.dark = 0; this.emit({ t: 'dark', on: false }); } }
    if (this.winch > 0) { this.winch = Math.max(0, this.winch - dt); if (this.winch === 0) this.emit({ t: 'open' }); else if (Math.floor(this.winch / 3.5) !== Math.floor((this.winch + dt) / 3.5)) this.noise(m.x, m.z, m.hidden ? 0 : 30, 'winch'); }

    if (i.act) this.act();
    if (i.toss) this.toss();
    let ix = i.x, iz = i.z; const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
    const pushing = len > 0.05;

    if (m.crawl) { m.crawl.t -= dt; if (m.crawl.t <= 0) { m.x = m.crawl.to.x; m.z = m.crawl.to.z; m.vx = m.vz = 0; m.crawl = null; this.emit({ t: 'hatch', x: m.x, z: m.z }); } }
    else if (m.hidden) { m.still = 0; }
    else {
      if (m.dig) {
        if (pushing && m.dig.t > 0.15) m.dig = null;
        else {
          const before = m.dig.t; m.dig.t += dt; m.yaw = Math.atan2(m.dig.c + 0.5 - m.x, m.dig.r + 0.5 - m.z);
          if (k.dig > 1 && Math.floor(before / 0.4) !== Math.floor(m.dig.t / 0.4)) this.noise(m.x, m.z, 2.4, 'dig');
          if (m.dig.t >= k.dig) { this.g.cells[m.dig.r][m.dig.c] = '.'; this.stats.digs++; this.emit({ t: 'dug', c: m.dig.c, r: m.dig.r }); m.dig = null; }
        }
      }
      const run = i.run && pushing && !m.winded && !m.dig; m.running = run;
      if (run) { m.wind -= dt / k.wind; if (m.wind <= 0) { m.wind = 0; m.winded = true; } } else { m.wind = Math.min(1, m.wind + dt * k.cooldown / 3.6); if (m.winded && m.wind > 0.35) m.winded = false; }
      // he walks the way he faces: he turns toward the wish, eased, and gives up speed for a large turn, so a turn right round is a pivot on the spot
      const err = pushing ? wrap(Math.atan2(ix, iz) - m.yaw) : 0; if (pushing) m.yaw = wrap(m.yaw + Math.sign(err) * Math.min(Math.abs(err) * (1 - Math.exp(-TURN.ease * dt)), TURN.max * dt));
      const top = m.dig ? 0 : (run ? k.sprint : k.sneak) * Math.min(1, len) * (pushing ? stride(wrap(Math.atan2(ix, iz) - m.yaw)) : 0), was = Math.hypot(m.vx, m.vz), speed = top > was ? Math.min(top, was + 24 * dt) : Math.max(top, was - 34 * dt);
      if (pushing) { m.vx = Math.sin(m.yaw) * speed; m.vz = Math.cos(m.yaw) * speed; } else { const q = was > 0 ? speed / was : 0; m.vx *= q; m.vz *= q; }
      const help = pushing && !m.dig ? this.squeeze(ix, iz) : { x: 0, z: 0 };
      const p = resolve(this.g, m.x + (m.vx + help.x) * dt, m.z + (m.vz + help.z) * dt, RADIUS, (c, r) => at(this.g, c, r) === 'X' && !this.exitOpen);
      m.vx = (p.x - m.x) / dt; m.vz = (p.z - m.z) / dt; m.x = p.x; m.z = p.z;
      const sp = Math.hypot(m.vx, m.vz), here = at(this.g, Math.floor(m.x), Math.floor(m.z)); m.cover = here === '"'; m.stride += sp * dt;
      if (m.stride > (run ? 0.95 : 0.62)) {
        m.stride = 0; const loose = here === ','; this.emit({ t: 'step', run, loose });
        if (run || loose) this.noise(m.x, m.z, (loose ? 3.6 : 3.1) * (run ? k.hush : 1), 'step');
      }
      m.still = sp < 0.05 && !m.dig ? m.still + dt : 0; m.basket = k.basket && m.still > 0.7;
      for (const it of this.items) if (!it.gone) { const d = Math.hypot(it.x - m.x, it.z - m.z), reach = it.kind === 'n' || it.kind === 'N' ? k.reach : 0.62;
        if (d < reach && (reach < 1 || d < 0.62 || sees(this.g, m.x, m.z, it.x, it.z))) { if (it.kind === 'm' && this.marbles >= k.pocket) continue; it.gone = true; const worth = it.kind === 'N' ? 8 : it.kind === 'n' ? 1 : 0;
          this.stats.noodles += worth; if (it.kind === 'm') this.marbles = Math.min(k.pocket, this.marbles + 2); if (it.kind === 'k') { m.key = true; this.emit({ t: 'unlocked' }); } this.emit({ t: 'pick', kind: it.kind, x: it.x, z: it.z, id: it.id, worth }); } }
      if (Math.floor(m.x) === this.g.exit[0] && m.z < this.g.exit[1] + 0.95 && this.exitOpen) { this.state = 'out'; this.emit({ t: 'out' }); return; }
      if (!k.dogs) for (const d of this.dogs) if (d.awake <= 0 && Math.hypot(d.x - m.x, d.z - m.z) < 1.35) this.wake(d);
    }

    for (let n = this.throws.length - 1; n >= 0; n--) { const h = this.throws[n]; h.t += dt; if (h.t >= h.dur) { this.throws.splice(n, 1); this.puddles.push({ x: h.x1, z: h.z1, r: k.spread }); this.emit({ t: 'land', x: h.x1, z: h.z1 }); this.noise(h.x1, h.z1, 6.5, 'marbles'); } }
    for (const d of this.dogs) d.awake = Math.max(0, d.awake - world);
    for (const c of this.cams) {
      c.yaw = c.face + Math.sin(this.t * Math.PI * 2 / c.period) * c.sweep;
      const d = this.dark <= 0 && !k.camBlind && this.exposed() ? this.looksAt(c.x, c.z, c.yaw, 0.42, c.range, m.x, m.z, m.cover && !m.running) : -1; c.seeing = d >= 0;
      c.notice = Math.max(0, Math.min(1, c.notice + (c.seeing ? k.notice / 0.8 : -0.6) * world)); if (c.notice >= 1) { c.notice = 0; this.alarm('camera'); }
    }
    for (const b of this.beams) {
      const to = b.path[(b.seg + 1) % b.path.length], dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz), s = b.speed * world; if (d <= s) { b.x = to.x; b.z = to.z; b.seg = (b.seg + 1) % b.path.length; } else { b.x += dx / d * s; b.z += dz / d * s; }
      b.seeing = !k.camBlind && this.exposed() && !(m.cover && !m.running) && Math.hypot(m.x - b.x, m.z - b.z) < b.r;
      b.notice = Math.max(0, Math.min(1, b.notice + (b.seeing ? k.notice / 0.45 : -0.7) * world)); if (b.notice >= 1) { b.notice = 0; this.alarm('beam'); }
    }
    for (const g of this.guards) { this.guard(g, world); if (this.state !== 'on') return; }
  }

  /** Where a throw would land if he let go now. */
  /** Gaps take care of themselves: a push that would clip the corner of an opening one square wide is eased toward the middle of it. */
  private squeeze(ix: number, iz: number): Pt {
    const m = this.me, none = { x: 0, z: 0 }, up = Math.abs(iz) >= Math.abs(ix), len = Math.hypot(ix, iz); if (Math.min(Math.abs(ix), Math.abs(iz)) / len > 0.5) return none;
    const s = Math.sign(up ? iz : ix), p = up ? m.x : m.z, here = Math.floor(up ? m.z : m.x), lane = Math.floor(p), next = p - lane > 0.5 ? lane + 1 : lane - 1;
    const open = (l: number, a: number) => up ? !solid(this.g, l, a) : !solid(this.g, a, l), depth = s * ((up ? m.z : m.x) - here - 0.5);
    if (depth < -0.3) return none; let want = -1;
    if (open(lane, here + s)) { if (!open(next, here + s)) want = lane; } else if (open(next, here + s) && open(next, here) && Math.abs(p - (next > lane ? next : lane)) < 0.36) want = next;
    if (want < 0) return none; const off = want + 0.5 - p; if (Math.abs(off) < 0.5 - RADIUS - 0.02) return none; const v = Math.sign(off) * 1.7 * len; return up ? { x: v, z: 0 } : { x: 0, z: v };
  }
  aim(): Pt { const m = this.me, dx = Math.sin(m.yaw), dz = Math.cos(m.yaw); let d = 0.4; while (d < 4.2 && !solidForThrow(this.g, m.x + dx * (d + 0.3), m.z + dz * (d + 0.3))) d += 0.1; return { x: m.x + dx * d, z: m.z + dz * d }; }
  private toss(): void {
    const m = this.me; if (this.marbles <= 0 || m.hidden || m.crawl) return;
    this.marbles--; const p = this.aim(), d = Math.hypot(p.x - m.x, p.z - m.z); this.throws.push({ x0: m.x, z0: m.z, x1: p.x, z1: p.z, t: 0, dur: 0.18 + d * 0.085 }); this.emit({ t: 'throw' });
  }
  get r01(): number { return this.r.next(); }
}
const solidForThrow = (g: Grid, x: number, z: number) => solid(g, Math.floor(x), Math.floor(z));
