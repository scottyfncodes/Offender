import { describe, it, expect } from 'vitest';
import { ROOMS, WINGS } from '../src/content/rooms';
import { makeKit } from '../src/content/tricks';
import { Room } from '../src/sim/room';
import { flood, solid, at, route, cellOf } from '../src/sim/grid';
import { solve } from './solver';

const kit = makeKit({}, {});
describe.each(ROOMS.map(r => [r.id, r] as const))('room %s', (_id, def) => {
  it('is drawn properly', () => {
    const w = def.map[0].length; for (const r of def.map) expect(r.length).toBe(w);
    const all = def.map.join(''); expect(all.match(/S/g)?.length).toBe(1); expect(all.match(/X/g)?.length).toBe(1);
    expect((all.match(/v/g) ?? []).length % 2).toBe(0);
    if (def.need === 'key') expect((all.match(/k/g) ?? []).length + def.guards.filter(g => g.key).length).toBe(1);
    if (def.need === 'winch') expect(all.match(/G/g)?.length).toBe(1);
    const room = new Room(def, false, 1, kit, 0, 0, 0), g = room.g;
    for (const q of def.guards) q.route.forEach(([c, r], i) => { expect(solid(g, c, r), `guard square ${c},${r}`).toBe(false); if (q.route.length > 1) { const n = q.route[(i + 1) % q.route.length]; expect(route(g, [c, r], [n[0], n[1]]).length, `guard leg ${c},${r}`).toBeGreaterThan(0); } });
  });
  it('lets him reach everything in it', () => {
    const room = new Room(def, false, 1, kit, 0, 0, 0), g = room.g, d = flood(g, g.start, (c, r) => !solid(g, c, r) || at(g, c, r) === 'W');
    for (const it of room.items) { const [c, r] = cellOf(it.x, it.z); expect(d[r * g.w + c], `${it.kind} at ${c},${r}`).toBeGreaterThan(0); }
    for (let r = 0; r < g.h; r++) for (let c = 0; c < g.w; c++) if ('LPWG'.includes(at(g, c, r))) expect([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => c + a >= 0 && c + a < g.w && r + b < g.h && d[(r + b) * g.w + c + a] >= 0), `${at(g, c, r)} at ${c},${r}`).toBe(true);
  });
  it.each([false, true])('can be crossed without being seen (mirrored: %s)', mirror => {
    const plan = solve(def, mirror); expect(plan, 'no unseen way across').not.toBeNull();
    if ((globalThis as any).process.env.PLANS) console.log(def.id.padEnd(12), mirror ? 'm' : ' ', plan!.time.toFixed(1) + 's');
  });
  it('can still be crossed unseen at the highest security', () => { expect(solve(def, false, 8)).not.toBeNull(); });
});
it('every wing has at least two rooms', () => { for (const w of WINGS) expect(ROOMS.filter(r => r.wing === w).length).toBeGreaterThanOrEqual(2); });
