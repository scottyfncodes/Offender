import { describe, it, expect } from 'vitest';
import { initialState, SAVE_VERSION, GameState } from '../src/core/state';
import { load, save, validate, SAVE_KEY, BACKUP_KEY, Store } from '../src/core/save';
import { step, steer, resolve, FEEL, Body } from '../src/sim/move';
import { solids, portals, doorOpen, CELL, CORRIDOR } from '../src/content/layout';
import { PLACES, nearby } from '../src/content/places';
import { act, rest } from '../src/sim/act';

const mem = (): Store & { data: Record<string, string> } => {
  const data: Record<string, string> = {};
  return { data, getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; }, removeItem: k => { delete data[k]; } };
};
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('saves', () => {
  it('round-trips a state exactly', () => {
    const st = mem(), s = act(act(initialState(new Date(0)), 'plant').state, 'lamp').state;
    expect(save(st, s)).toBe(true);
    const r = load(st);
    expect(r.kind).toBe('ok');
    if (r.kind === 'ok') { expect(r.state).toEqual(s); expect(r.fromBackup).toBe(false); }
  });
  it('reports no save when there is none', () => { expect(load(mem()).kind).toBe('none'); });
  it('falls back to the backup when the newest save is damaged, and says so', () => {
    const st = mem(), a = initialState(new Date(0)), b = rest(a).state;
    save(st, a); save(st, b);
    st.data[SAVE_KEY] = '{"version":1,"state":{"day":"tuesday"';
    const r = load(st);
    expect(r.kind).toBe('ok');
    if (r.kind === 'ok') { expect(r.fromBackup).toBe(true); expect(r.state).toEqual(a); }
  });
  it('never treats a damaged save as a missing one', () => {
    const st = mem(); st.data[SAVE_KEY] = 'not json'; st.data[BACKUP_KEY] = '[]';
    expect(load(st).kind).toBe('corrupt');
  });
  it('does not overwrite a good backup with a damaged save', () => {
    const st = mem(), a = initialState(new Date(0));
    save(st, a); save(st, a);
    st.data[SAVE_KEY] = 'garbage';
    save(st, rest(a).state);
    expect(JSON.parse(st.data[BACKUP_KEY]).state).toEqual(a);
  });
  it('rejects states that are the wrong shape or out of range', () => {
    const good = initialState(new Date(0));
    expect(validate(good).ok).toBe(true);
    const bads: any[] = [null, 4, { ...good, version: SAVE_VERSION + 1 }, { ...good, time: 'noon' }, { ...good, day: 0 }, { ...good, day: 1.5 },
      { ...good, norman: { x: NaN, z: 0, yaw: 0 } }, { ...good, norman: { x: 9999, z: 0, yaw: 0 } }, { ...good, cell: { lampOn: 1 } },
      { ...good, seen: { a: 'yes' } }, { ...good, talks: { a: 'x' } }, { ...good, settings: {} }];
    for (const b of bads) expect(validate(b).ok).toBe(false);
  });
  it('drops fields it does not know rather than keeping untrusted data', () => {
    const v = validate({ ...initialState(new Date(0)), surprise: { evil: true } });
    expect(v.ok && 'surprise' in v.state).toBe(false);
  });
});

describe('movement', () => {
  const start = (): Body => ({ x: 0.25, z: 0.55, vx: 0, vz: 0, yaw: Math.PI });
  const day = solids({ time: 'morning' }), night = solids({ time: 'night' });
  const clear = (b: Body, boxes = day) => boxes.every(q => { const cx = Math.max(q.minX, Math.min(b.x, q.maxX)), cz = Math.max(q.minZ, Math.min(b.z, q.maxZ)); return Math.hypot(b.x - cx, b.z - cz) >= FEEL.radius - 1e-6; });

  it('reaches full speed within a quarter of a second and never exceeds it', () => {
    let b = { ...start(), yaw: 0 }; for (let i = 0; i < 15; i++) b = step(b, 0, 1, 1 / 60, []);
    expect(Math.hypot(b.vx, b.vz)).toBeCloseTo(FEEL.maxSpeed, 3);
    for (let i = 0; i < 120; i++) { b = step(b, 0.7, 0.7, 1 / 60, []); expect(Math.hypot(b.vx, b.vz)).toBeLessThanOrEqual(FEEL.maxSpeed + 1e-6); }
  });
  it('stops within a fifth of a second of letting go', () => {
    let b = start(); for (let i = 0; i < 30; i++) b = step(b, 1, 0, 1 / 60, []);
    for (let i = 0; i < 12; i++) b = step(b, 0, 0, 1 / 60, []);
    expect(b.vx).toBe(0); expect(b.vz).toBe(0);
  });
  it('responds in the first frame', () => {
    const b = step(start(), 1, 0, 1 / 60, []);
    expect(b.x).toBeGreaterThan(0.25);
  });
  it('never ends a step inside anything, however he is steered, at any frame rate', () => {
    for (const [dt, seed] of [[1 / 120, 1], [1 / 60, 2], [1 / 30, 3], [1 / 12, 4]] as const) {
      const r = rng(seed * 7919); let b = start(), a = 0;
      for (let i = 0; i < 6000; i++) {
        if (i % 20 === 0) a = r() * Math.PI * 2;
        b = step(b, Math.sin(a), Math.cos(a), dt, day);
        expect(clear(b)).toBe(true);
        expect(b.x).toBeGreaterThan(CORRIDOR.x0 - 0.01); expect(b.x).toBeLessThan(CORRIDOR.x1 + 0.01);
        expect(b.z).toBeGreaterThan(CELL.z0 - 0.01); expect(b.z).toBeLessThan(CORRIDOR.z1 + 0.01);
      }
    }
  });
  it('can walk out of the open door by day and cannot at night', () => {
    let b: Body = { x: 0.05, z: 1.0, vx: 0, vz: 0, yaw: 0 };
    for (let i = 0; i < 120; i++) b = step(b, 0, 1, 1 / 60, day);
    expect(b.z).toBeGreaterThan(2.2);
    b = { x: 0.05, z: 1.0, vx: 0, vz: 0, yaw: 0 };
    for (let i = 0; i < 240; i++) b = step(b, 0, 1, 1 / 60, night);
    expect(b.z).toBeLessThan(1.72);
    expect(doorOpen({ time: 'night' })).toBe(false);
  });
  it('slides along a wall instead of sticking to it', () => {
    let b: Body = { x: 1.0, z: 0.8, vx: 0, vz: 0, yaw: 0 };
    for (let i = 0; i < 60; i++) b = step(b, 1, 1, 1 / 60, day);
    expect(b.z).toBeGreaterThan(1.3);
  });
  it('is pushed out cleanly if he ever starts inside something', () => {
    const p = resolve(-0.85, -0.7, FEEL.radius, day);
    expect(clear({ ...start(), x: p.x, z: p.z })).toBe(true);
  });
  it('walks the way he faces: never sideways, never backwards, even while turning right round', () => {
    for (const turn of [Math.PI / 2, Math.PI * 0.75, Math.PI]) {
      let b: Body = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0 }; for (let i = 0; i < 60; i++) b = step(b, 0, 1, 1 / 60, []);
      for (let i = 0; i < 60; i++) {
        b = step(b, Math.sin(turn), Math.cos(turn), 1 / 60, []);
        const sp = Math.hypot(b.vx, b.vz);
        if (sp > 0.05) expect(Math.abs(Math.sin(b.yaw) * b.vz - Math.cos(b.yaw) * b.vx) / sp).toBeLessThan(0.01);   // velocity along his facing
      }
      expect(Math.hypot(b.vx, b.vz)).toBeCloseTo(FEEL.maxSpeed, 2);                // and he is back at full speed within a second
    }
  });
  it('turns right round and is walking back at speed in well under half a second', () => {
    let b: Body = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0 }; for (let i = 0; i < 60; i++) b = step(b, 0, 1, 1 / 60, []);
    let t = 0; while (t < 2 && !(b.vz < -1.4)) { b = step(b, 0, -1, 1 / 60, []); t += 1 / 60; }
    expect(t).toBeLessThan(0.4);
  });
  it('keeps his speed through a gentle curve', () => {
    let b: Body = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0 }; for (let i = 0; i < 60; i++) b = step(b, 0, 1, 1 / 60, []);
    for (let i = 0; i < 60; i++) { const a = i * 0.012; b = step(b, Math.sin(a), Math.cos(a), 1 / 60, []); }
    expect(Math.hypot(b.vx, b.vz)).toBeGreaterThan(FEEL.maxSpeed * 0.97);
  });
  it('is guided through the cell door when the thumb is a little off, and not when he is not heading for it', () => {
    const ps = portals({ time: 'morning' }); let ok = 0, n = 0;
    for (let x = -0.7; x <= 0.8; x += 0.1) for (const off of [-20, -10, 0, 10, 20]) {
      const a = off * Math.PI / 180, cross = x + Math.tan(a) * 1.1; if (cross < -0.6 || cross > 0.7) continue;   // aimed within 15 cm of the frame
      let b: Body = { x, z: 0.7, vx: 0, vz: 0, yaw: 0 }; n++;
      for (let i = 0; i < 180 && b.z < 2.2; i++) { const w = steer(b, Math.sin(a), Math.cos(a), ps); b = step(b, w.x, w.z, 1 / 60, day); }
      if (b.z >= 2.2) ok++;
    }
    expect(ok).toBe(n);
    expect(steer({ x: 1.0, z: 1.0 }, 1, 0, ps)).toEqual({ x: 1, z: 0 });              // walking along the bars: left alone
    expect(steer({ x: 0.05, z: 1.0 }, 0, 1, ps)).toEqual({ x: 0, z: 1 });             // already clear: left alone
    expect(steer({ x: 0.05, z: 1.0 }, 0, 1, portals({ time: 'night' }))).toEqual({ x: 0, z: 1 });   // the door is shut: nothing to guide him to
  });
  it('turns to face where he is going', () => {
    let b = start(); for (let i = 0; i < 40; i++) b = step(b, 1, 0, 1 / 60, []);
    expect(b.yaw).toBeCloseTo(Math.PI / 2, 2);
  });
});

describe('places', () => {
  it('can all be stood at, by day', () => {
    const day = solids({ time: 'morning' });
    for (const p of PLACES) { const q = resolve(p.x, p.z, FEEL.radius, day); expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(p.r * 0.75); }
  });
  it('offers the nearest thing, and nothing when nothing is near', () => {
    const s = initialState(new Date(0));
    expect(nearby(s, 0.2, -1.3)?.id).toBe('plant');
    expect(nearby(s, 0.3, 0.6)).toBeNull();
    expect(nearby(s, 0.05, 1.42)).toBeNull();                       // the door has nothing to say by day
    expect(nearby({ ...s, time: 'night' }, 0.05, 1.42)?.id).toBe('door');
  });
  it('gives every place words for the button and something that happens', () => {
    for (const time of ['morning', 'evening', 'night'] as const) for (const p of PLACES) {
      const s: GameState = { ...initialState(new Date(0)), time };
      if (p.label(s) === null) continue;
      expect(p.label(s)!.length).toBeGreaterThan(2);
      if (time === 'night' && (p.id === 'doyle')) continue;         // he cannot reach Doyle at night
      const o = act(s, p.id);
      expect(o.effects.length).toBeGreaterThan(0);
    }
  });
});

describe('doing things', () => {
  it('waters the plant once a day', () => {
    const a = act(initialState(new Date(0)), 'plant');
    expect(a.state.cell.plantWatered).toBe(true);
    expect(a.effects.some(e => e.kind === 'gesture' && e.name === 'water')).toBe(true);
    const b = act(a.state, 'plant');
    expect(b.effects.some(e => e.kind === 'gesture' && e.name === 'water')).toBe(false);
  });
  it('moves time only when he rests: morning, evening, night, and a new day', () => {
    let s = initialState(new Date(0));
    s = rest(s).state; expect([s.time, s.day]).toEqual(['evening', 1]);
    s = rest(s).state; expect([s.time, s.day]).toEqual(['night', 1]);
    s = act(s, 'plant').state;
    s = rest(s).state; expect([s.time, s.day]).toEqual(['morning', 2]);
    expect(s.cell.plantWatered).toBe(false);
  });
  it('never takes anything away', () => {
    const r = rng(42); let s = initialState(new Date(0));
    const ids = PLACES.map(p => p.id);
    for (let i = 0; i < 500; i++) {
      const before = s, id = ids[Math.floor(r() * ids.length)];
      if (PLACES.find(p => p.id === id)!.label(s) === null) continue;
      s = act(s, id).state;
      for (const k of Object.keys(before.seen)) expect(s.seen[k]).toBe(true);     // what he has seen stays seen
      expect(s.day).toBeGreaterThanOrEqual(before.day);
      expect(validate(s).ok).toBe(true);                                           // and every state is one that can be saved
    }
  });
  it('gives Doyle a clue once per block and small talk after', () => {
    let s = initialState(new Date(0));
    const a = act(s, 'doyle'); const t1 = a.effects.find(e => e.kind === 'talk');
    expect(t1 && t1.kind === 'talk' && t1.talk.replies?.length).toBe(3);
    const b = act(a.state, 'doyle'); const t2 = b.effects.find(e => e.kind === 'talk');
    expect(t2 && t2.kind === 'talk' && !t2.talk.replies).toBe(true);
    s = rest(b.state).state;
    const c = act(s, 'doyle'); const t3 = c.effects.find(e => e.kind === 'talk');
    expect(t3 && t3.kind === 'talk' && t3.talk.replies?.length).toBe(3);
  });
});
