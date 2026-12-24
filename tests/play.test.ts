import { describe, it, expect } from 'vitest';
import { ROOMS, RoomDef } from '../src/content/rooms';
import { makeKit, TRICKS, UPGRADES } from '../src/content/tricks';
import { Room, Ev, Intent, STEP, VIEW } from '../src/sim/room';
import { sees, solid, resolve } from '../src/sim/grid';
import { initialState, SAVE_VERSION } from '../src/core/state';
import { load, save, validate, SAVE_KEY, BACKUP_KEY } from '../src/core/save';
import { begin, buy, choose, costOf, cross, finish, LENGTH, offer, plan } from '../src/sim/run';
import { headline } from '../src/content/words';
import { rng } from '../src/core/rng';
import { solve } from './solver';

const still: Intent = { x: 0, z: 0, run: false, act: false, toss: false };
const def = (map: string[], more: Partial<RoomDef> = {}): RoomDef => ({ id: 't', name: 't', wing: 'block', need: 'none', map, guards: [], ...more });
const make = (d: RoomDef, o: { tricks?: Record<string, number>; excuses?: number; marbles?: number } = {}) => new Room(d, false, 1, makeKit(o.tricks ?? {}, {}), 0, o.excuses ?? 0, o.marbles ?? 0);
const run = (r: Room, secs: number, i: Partial<Intent> | ((t: number) => Partial<Intent>) = {}): Ev[] => { const ev: Ev[] = []; for (let n = 0; n < secs * 60 && r.state === 'on'; n++) { r.step({ ...still, ...(typeof i === 'function' ? i(n / 60) : i) }); ev.push(...r.drain()); } return ev; };
const has = (e: Ev[], t: Ev['t']) => e.some(x => x.t === t);
const HALL = ['#######X#######', '#.............#', '#.............#', '#.............#', '#.............#', '#.............#', '#######S#######'];

describe('the solver\'s way across, walked in the real rules', () => {
  it.each(ROOMS.map(r => [r.id, r] as const))('%s: reaches the door, and nobody sees him', (_id, d) => {
    const p = solve(d, false)!; const r = new Room(d, false, 1, makeKit({}, {}), 0, 0, 0); let i = 0, acted = false; const ev: Ev[] = [];
    for (let n = 0; n < 90 * 60 && r.state === 'on'; n++) {
      const t = n * STEP; while (i < p.cells.length - 1 && p.cells[i + 1].t <= t + 1e-6) i++;
      const next = p.cells[Math.min(i + 1, p.cells.length - 1)], to = t >= p.cells[i].t ? next : p.cells[i], dx = to.c + 0.5 - r.me.x, dz = to.r + 0.5 - r.me.z, dd = Math.hypot(dx, dz), moving = dd > 0.03;
      const wantAct = d.need === 'key' && !r.me.key && r.reach()?.kind === 'pinch' && !acted;
      const k = Math.min(1, dd * 9); r.step({ ...still, x: moving ? dx / dd * k : 0, z: moving ? dz / dd * k : 0, act: wantAct }); if (wantAct && r.me.key) acted = true; ev.push(...r.drain());
      if (d.need === 'winch' && i >= p.cells.length - 1) { r.winch = 0; }                         // the winch has its own test
      if (i >= p.cells.length - 1 && t > p.time + 1) r.step({ ...still, z: -1 });
    }
    expect(r.stats.spotted, JSON.stringify(ev.filter(e => e.t === 'spotted' || e.t === 'camera' || e.t === 'beam'))).toBe(0);
    expect(r.state).toBe('out');
  });
});

describe('being seen', () => {
  const guard = { route: [[7, 1, 99, 0]] as [number, number, number, number][] };
  it('is caught if he stands in front of a guard, and time to notice grows with distance', () => {
    const near = make(def(HALL, { guards: [guard] })), far = make(def(HALL, { guards: [guard] })); near.me.z = 3.0; far.me.z = 6.2;
    const t = (r: Room) => { let n = 0; while (r.state === 'on' && !has(r.drain(), 'spotted') && n < 600) { r.step(still); n++; } return n; };
    expect(t(near)).toBeLessThan(t(far)); expect(near.guards[0].mode).toBe('chase');
    const r = make(def(HALL, { guards: [guard] })); r.me.z = 3; run(r, 6); expect(r.state).toBe('caught');
  });
  it('is not seen behind a wall, in a locker, or under a sheet, and is through bars', () => {
    for (const [row, seen] of [['#######c#######', false], ['#......=......#', true], ['#......t......#', true]] as const) {
      const m = [...HALL]; m[3] = row; const r = make(def(m, { guards: [guard] })); r.me.z = 5; run(r, 2); expect(r.stats.spotted > 0, row).toBe(seen);
    }
    const sheet = [...HALL]; sheet[5] = '#......"......#'; const a = make(def(sheet, { guards: [guard] })); a.me.z = 5.5; run(a, 3); expect(a.stats.spotted).toBe(0);
    const lock = [...HALL]; lock[4] = '#......L......#'; const b = make(def(lock, { guards: [guard] })); b.me.z = 5.4; const e = run(b, 0.1, t => ({ act: t === 0 })); expect(has(e, 'hide')).toBe(true); run(b, 3); expect(b.stats.spotted).toBe(0); expect(b.me.hidden).not.toBeNull();
  });
  it('an excuse buys his freedom once', () => {
    const r = make(def(HALL, { guards: [guard] }), { excuses: 1 }); r.me.z = 3; const e = run(r, 12); expect(has(e, 'excuse')).toBe(true); expect(r.excuses).toBe(0); expect(r.state).toBe('caught'); expect(r.stats.excuses).toBe(1);
  });
  it('looks agree with the light: a point is seen exactly when nothing opaque is between', () => {
    const g = make(def(['#####X#####', '#.........#', '#...c.....#', '#.........#', '#####S#####'])).g;
    expect(sees(g, 4.5, 1.5, 4.5, 3.5)).toBe(false); expect(sees(g, 2.5, 1.5, 2.5, 3.5)).toBe(true); expect(sees(g, 4.5, 3.5, 4.5, 1.5)).toBe(false);
  });
});
describe('getting about', () => {
  it('sneaking is silent and running is not; bed socks help', () => {
    const e = (tricks: Record<string, number>, r: boolean) => run(make(def(HALL), { tricks }), 1, { z: -1, run: r }).filter((x): x is Extract<Ev, { t: 'noise' }> => x.t === 'noise');
    expect(e({}, false).length).toBe(0); const loud = e({}, true), soft = e({ socks: 1 }, true); expect(loud.length).toBeGreaterThan(0); expect(soft[0].r).toBeLessThan(loud[0].r);
  });
  it('marbles bring a guard, and then bring him down', () => {
    const r = make(def(HALL, { guards: [{ route: [[2, 1, 99, 270]] }] }), { marbles: 1 }); const e = run(r, 9, t => ({ toss: Math.abs(t - 0.2) < 0.005 }));
    expect(has(e, 'land')).toBe(true); expect(has(e, 'huh')).toBe(true); expect(has(e, 'slip')).toBe(true); expect(r.marbles).toBe(0);
  });
  it('digs a soft wall, uses a hatch, and pulls the lights', () => {
    const m = ['#######X#######', '#.............#', '#######W#######', '#.v...P...v...#', '#.............#', '#.............#', '#######S#######'];
    const r = make(def(m)); r.me.x = 7.5; r.me.z = 3.4; expect(r.reach()?.kind).toBe('dig'); const e = run(r, 2.2, t => ({ act: t === 0 })); expect(has(e, 'dug')).toBe(true); expect(solid(r.g, 7, 2)).toBe(false);
    r.me.x = 2.5; r.me.z = 3.5; run(r, 1.1, t => ({ act: t === 0 })); expect(r.me.x).toBeCloseTo(10.5);
    r.me.x = 6.5; r.me.z = 4.4; run(r, 0.1, t => ({ act: t === 0 })); expect(r.dark).toBeGreaterThan(10);
  });
  it('the last gate opens only after the winch has turned', () => {
    const m = ['#######X#######', '#......G......#', '#.............#', '#######S#######'], r = make(def(m, { need: 'winch' }));
    expect(r.exitOpen).toBe(false); r.me.z = 2.4; run(r, 1, t => ({ act: t === 0 })); expect(r.exitOpen).toBe(false); expect(r.heat).toBe(2); const e = run(r, 11); expect(has(e, 'open')).toBe(true); expect(r.exitOpen).toBe(true);
  });
  it('never ends up inside anything, however he is pushed about', () => {
    const q = rng(9); for (const d of ROOMS) { const r = new Room(d, q.next() < 0.5, 3, makeKit({}, {}), 0, 99, 9); r.ghost = true; let x = 0, z = 0;
      for (let n = 0; n < 1500; n++) { if (n % 25 === 0) { x = q.next() * 2 - 1; z = q.next() * 2 - 1; } r.step({ x, z, run: q.next() < 0.5, act: false, toss: false }); const p = resolve(r.g, r.me.x, r.me.z, 0.25); expect(Math.hypot(p.x - r.me.x, p.z - r.me.z)).toBeLessThan(0.02); if (r.state !== 'on') break; } }
  });
  it('the same seed and the same inputs give the same night', () => {
    const go = () => { const r = new Room(ROOMS[2], true, 77, makeKit({}, {}), 2, 2, 3), q = rng(5); for (let n = 0; n < 1800; n++) r.step({ x: q.next() - 0.5, z: -q.next(), run: q.next() < 0.3, act: q.next() < 0.02, toss: q.next() < 0.01 }); return JSON.stringify([r.me, r.guards, r.stats]); };
    expect(go()).toBe(go());
  });
});
describe('a night', () => {
  const fresh = () => initialState(new Date(0)), stats = { time: 20, spotted: 0, noodles: 10, noodlesAll: 12, excuses: 0, pinched: 0, slips: 0, hides: 0, digs: 0 };
  it('is ten rooms through five wings, ending at the last wall, and begins gently the first time', () => {
    for (let seed = 1; seed < 60; seed++) { const p = plan({ seed }); expect(p.length).toBe(LENGTH); expect(new Set(p.map(s => s.def.id)).size).toBe(LENGTH); expect(p[9].def.id).toBe('wall'); expect(p.map(s => s.def)).toEqual(plan({ seed }).map(s => s.def)); expect(plan({ seed }, true)[0].def.id).toBe('landing'); }
  });
  it('can be played to the end, pays more for a clean streak, and unlocks harder nights', () => {
    let s = begin(fresh(), 42); const pays: number[] = [];
    for (let i = 0; i < LENGTH; i++) { const c = cross(s, stats, s.run!.excuses, s.run!.marbles); s = c.state; pays.push(c.pay.clean); expect(c.free).toBe(i === LENGTH - 1); if (!c.free) { expect(new Set(s.run!.offer).size).toBe(3); s = choose(s, s.run!.offer![0]); expect(s.run!.offer).toBeNull(); } }
    expect(pays[5]).toBeGreaterThan(pays[0]); const f = finish(s, true, null); expect(f.state.escapes).toBe(1); expect(f.state.level).toBe(1); expect(f.night.postcard).toBe('ducks'); expect(f.state.run).toBeNull(); expect(f.state.noodles).toBeGreaterThan(s.noodles);
  });
  it('takes nothing away when he is caught, except time', () => {
    let s = begin({ ...fresh(), noodles: 50, upgrades: { lungs: 1 } }, 3); s = cross(s, stats, 1, 1).state; const f = finish(s, false, { ...stats, spotted: 1, noodles: 4 });
    expect(f.state.noodles).toBeGreaterThanOrEqual(s.noodles + 4); expect(f.state.upgrades).toEqual({ lungs: 1 }); expect(f.state.sentence).toBeGreaterThan(412); expect(f.state.night).toBe(2); expect(f.state.best.depth).toBe(1);
  });
  it('never offers what he cannot use', () => {
    let s = begin(fresh(), 8); s = { ...s, run: { ...s.run!, tricks: Object.fromEntries(TRICKS.slice(2).map(t => [t.id, t.max])) } }; expect(offer(s, s.run!).sort()).toEqual(['socks', 'tea']);
    s = { ...s, run: { ...s.run!, offer: ['socks'] } }; expect(choose(s, 'tea')).toBe(s);
  });
  it('Walt takes noodles, only if he has them, and only up to the last one', () => {
    let s = { ...fresh(), noodles: 59 }; expect(buy(s, 'story')).toBe(s); s = { ...s, noodles: 9999 }; for (const u of UPGRADES) { for (const _ of u.cost) s = buy(s, u.id); expect(costOf(s, u.id)).toBeNull(); expect(buy(s, u.id)).toBe(s); } expect(s.noodles).toBeGreaterThan(0);
  });
  it('the paper always has something to print', () => { for (let i = 0; i < 40; i++) { const s = begin(fresh(), i), f = finish(s, i % 4 === 0, stats), h = headline(f.night, i * 7); expect(h.head.length).toBeGreaterThan(3); expect(h.body).not.toMatch(/undefined|NaN/); } });
});
describe('saves', () => {
  const mem = () => { const data: Record<string, string> = {}; return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; }, removeItem: (k: string) => { delete data[k]; } }; };
  it('round-trips, mid-night and all', () => { const st = mem(), s = begin(initialState(new Date(0)), 5); save(st, s); const l = load(st); expect(l.kind === 'ok' && l.state).toEqual(s); });
  it('brings a version 1 save forward', () => {
    const st = mem(), v1 = { version: 1, meta: { createdAt: '2026-12-01T00:00:00.000Z', playSeconds: 321 }, day: 7, time: 'evening', norman: { x: 0, z: 0, yaw: 0 }, cell: { lampOn: true, radioOn: false, plantWatered: true }, seen: { plant: true }, talks: { doyle: 2 }, settings: { sound: false } };
    st.data[SAVE_KEY] = JSON.stringify({ version: 1, savedAt: 'x', state: v1 }); const l = load(st); expect(l.kind).toBe('ok'); if (l.kind === 'ok') { expect(l.state.night).toBe(7); expect(l.state.meta.playSeconds).toBe(321); expect(l.state.settings.sound).toBe(false); expect(l.state.version).toBe(SAVE_VERSION); }
  });
  it('falls back to the backup, and says when nothing can be read', () => {
    const st = mem(), a = initialState(new Date(0)); save(st, a); save(st, { ...a, noodles: 5 }); st.data[SAVE_KEY] = '{'; const l = load(st); expect(l.kind === 'ok' && l.fromBackup && l.state).toEqual(a); st.data[BACKUP_KEY] = 'x'; expect(load(st).kind).toBe('corrupt'); expect(load(mem()).kind).toBe('none');
  });
  it('refuses nonsense, drops strangers, and lets a damaged run go without losing the career', () => {
    const g = initialState(new Date(0)); for (const b of [null, 3, { ...g, version: 9 }, { ...g, night: 0 }, { ...g, noodles: -1 }, { ...g, noodles: 1.5 }, { ...g, upgrades: { a: 'x' } }, { ...g, best: {} }, { ...g, settings: { sound: 1 } }]) expect(validate(b).ok).toBe(false);
    const v = validate({ ...g, noodles: 9, extra: 1, run: { seed: 'no' } }); expect(v.ok && v.state.run).toBeNull(); expect(v.ok && v.state.noodles).toBe(9); expect(v.ok && 'extra' in v.state).toBe(false);
  });
});
void VIEW;

describe('how he walks (accepted on a phone: preserve it)', () => {
  it('never moves off the way he faces, and turns right round quickly', () => {
    const r = make(def(HALL)); r.me.x = 7.5; r.me.z = 3.5; run(r, 0.5, { x: 1 }); let worst = 0, back = -1;
    for (let n = 0; n < 60; n++) { r.step({ ...still, x: -1 }); const m = r.me, v = Math.hypot(m.vx, m.vz); if (v > 0.1) worst = Math.max(worst, Math.acos(Math.min(1, (m.vx * Math.sin(m.yaw) + m.vz * Math.cos(m.yaw)) / v))); if (back < 0 && m.vx < -1.9) back = n / 60; }
    expect(worst).toBeLessThan(0.02); expect(back).toBeGreaterThan(0); expect(back).toBeLessThan(0.45);
  });
  it('gets through a gap one square wide when he is a little off it, and is not pulled about when he is not heading for it', () => {
    const GAP = ['#######X#######', '#.............#', '#######.#######', '#.............#', '#.............#', '#.............#', '#######S#######'];
    for (const off of [-0.4, -0.25, 0.25, 0.4]) { const r = make(def(GAP)); r.me.x = 7.5 + off; r.me.z = 4.5; run(r, 1.8, { z: -1 }); expect(r.me.z, `off by ${off}`).toBeLessThan(2); }
    const r = make(def(GAP)); r.me.x = 4.5; r.me.z = 3.5; run(r, 1, { z: -1 }); expect(r.me.x).toBeCloseTo(4.5, 3);
  });
});

describe('guards are solid people in a solid building', () => {
  it.each(ROOMS.map(r => [r.id, r] as const))('%s: chasing, looking and going home, nobody walks through anything', (_id, d) => {
    for (const mirror of [false, true]) {
      const r = new Room(d, mirror, 5, makeKit({}, {}), 4, 40, 3), pick = rng(d.id.length * 31 + (mirror ? 1 : 0)); let x = 0, z = -1, worst = 0, him = false;
      for (let n = 0; n < 60 * 60 && r.state === 'on'; n++) {                          // a noisy fool: runs about at random, throwing things
        if (n % 40 === 0) { const a = pick.next() * Math.PI * 2; x = Math.cos(a); z = Math.sin(a) - 0.3; }
        r.step({ x, z, run: n % 400 < 200, act: false, toss: n % 600 === 0 }); if (n % 600 === 1) r.marbles = 3;
        for (const g of r.guards) { const c = Math.floor(g.x), q = Math.floor(g.z); if (solid(r.g, c, q)) worst = Math.max(worst, Math.min(g.x - c, c + 1 - g.x, g.z - q, q + 1 - g.z)); }
        if (solid(r.g, Math.floor(r.me.x), Math.floor(r.me.z)) && !r.me.hidden) him = true;
      }
      expect(worst, 'how deep a guard got into something solid').toBeLessThan(0.12); expect(him).toBe(false);
    }
  });
});
