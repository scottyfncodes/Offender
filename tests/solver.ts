// Proves a room fair: finds a way across that nobody sees, by searching places and moments together.
// The guards run in the real rules with nobody there; he walks one square at a time or waits.
import { RoomDef } from '../src/content/rooms';
import { makeKit } from '../src/content/tricks';
import { Room, STEP } from '../src/sim/room';
import { at, solid, Cell } from '../src/sim/grid';

const DT = 0.12;                                     // how finely moments are told apart
export interface Plan { cells: { c: number; r: number; t: number }[]; time: number; noodles: number; }
const wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };

export function solve(def: RoomDef, mirror: boolean, level = 0, horizon = 75): Plan | null {
  const room = new Room(def, mirror, 1, makeKit({}, {}), level, 0, 0); room.ghost = true; room.me.x = -50;
  const g = room.g, W = g.w, H = g.h, T = Math.floor(horizon / DT), sub = Math.round(DT / STEP);
  const danger = new Uint8Array(W * H * T), behind = new Uint8Array(W * H * T);          // may he be here now; is he behind the key now
  for (let t = 0; t < T; t++) {
    const views = room.guards.map(q => ({ q, v: room.viewOf(q) }));
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      if (solid(g, c, r)) continue; const x = c + 0.5, z = r + 0.5, cover = at(g, c, r) === '"', i = (t * H + r) * W + c;
      let bad = false;
      for (const { q, v } of views) {
        const d = Math.hypot(q.x - x, q.z - z); if (d < 0.6 && !q.desk) bad = true;
        if (v) for (const [ox, oz] of [[0, 0], [0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) if (room.looksAt(q.x, q.z, q.yaw, v.half + 0.05, v.range + 0.2, x + ox, z + oz, cover) >= 0) bad = true;
        if (q.key && d < 1.1 && Math.abs(wrap(Math.atan2(x - q.x, z - q.z) - q.yaw)) > 1.5) behind[i] = 1;
      }
      for (const m of room.cams) if (room.looksAt(m.x, m.z, m.yaw, 0.47, m.range + 0.2, x, z, cover) >= 0) bad = true;
      if (!cover) for (const b of room.beams) if (Math.hypot(b.x - x, b.z - z) < b.r + 0.3) bad = true;
      for (const d of room.dogs) if (Math.hypot(d.x - x, d.z - z) < 1.4) bad = true;
      if (bad) danger[i] = 1;
    }
    for (let s = 0; s < sub; s++) room.step({ x: 0, z: 0, run: false, act: false, toss: false });
  }
  const pace = Math.ceil(1 / room.kit.sneak / DT), floorKey = def.map.some(r => r.includes('k'));
  const loose = (c: number, r: number) => at(g, c, r) === ',';
  // states: square, moment, stage (0 before the key or winch, 1 after)
  const N = W * H * T, seen = new Uint8Array(N * 2), from = new Int32Array(N * 2).fill(-1), stage0 = def.need === 'none' || def.need === 'winch' ? 1 : 0;
  const id = (c: number, r: number, t: number, s: number) => ((s * T + t) * H + r) * W + c;
  let layer: number[][] = Array.from({ length: T }, () => []); const s0 = id(g.start[0], g.start[1], 0, stage0); seen[s0] = 1; layer[0].push(s0);
  const exits: Cell = g.exit;
  for (let t = 0; t < T - pace; t++) for (const cur of layer[t]) {
    const c = cur % W, r = Math.floor(cur / W) % H, s = Math.floor(cur / (W * H * T));
    if (s === 1 && c === exits[0] && r === exits[1]) {
      const cells: Plan['cells'] = []; for (let q = cur; q >= 0; q = from[q]) cells.push({ c: q % W, r: Math.floor(q / W) % H, t: (Math.floor(q / (W * H)) % T) * DT });
      return { cells: cells.reverse(), time: t * DT, noodles: 0 };
    }
    const push = (nc: number, nr: number, nt: number, ns: number) => { const q = id(nc, nr, nt, ns); if (!seen[q]) { seen[q] = 1; from[q] = cur; layer[nt].push(q); } };
    if (s === 0 && (floorKey ? at(g, c, r) === 'k' : behind[(t * H + r) * W + c])) { push(c, r, t, 1); }
    if (!danger[((t + 1) * H + r) * W + c]) push(c, r, t + 1, s);
    for (const [dc, dr] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
      const nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc >= W || nr >= H || solid(g, nc, nr) || loose(nc, nr)) continue; if (nc === exits[0] && nr === exits[1] && s === 0) continue;
      let ok = true; for (let q = 1; q <= pace && ok; q++) { const i = (t + q) * H; if (q <= pace - 1 && danger[(i + r) * W + c]) ok = false; if (q >= 2 && danger[(i + nr) * W + nc]) ok = false; }
      if (ok) push(nc, nr, t + pace, s);
    }
  }
  if ((globalThis as any).process.env.WHY) {                              // draw how far he got: digits are the stage reached
    const rows: string[] = []; for (let r = 0; r < H; r++) { let o = ''; for (let c = 0; c < W; c++) { let m = -1; for (let s = 0; s < 2; s++) for (let t = 0; t < T; t++) if (seen[id(c, r, t, s)]) { m = s; break; } o += m < 0 ? (solid(g, c, r) ? at(g, c, r) : '.') : '' + m; } rows.push(o); }
    console.log(def.id + ' stuck\n' + rows.join('\n'));
  }
  return null;
}
