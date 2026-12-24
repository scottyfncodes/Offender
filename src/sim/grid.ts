// A room as squares: what can be walked on, what can be seen through, and the shortest way between two places.
// One square is one unit. North (the way out) is -z, up the screen.
import type { RoomDef } from '../content/rooms';

export type Pt = { x: number; z: number };
export type Cell = [number, number];

const SOLID = new Set(['#', '=', 'c', 't', 'L', 'W', 'P', 'G', 'd']);
const OPAQUE = new Set(['#', 'c', 'L', 'W', 'P', '"']);

export interface Grid { w: number; h: number; cells: string[][]; start: Cell; exit: Cell; }

export function parse(def: RoomDef, mirror: boolean): Grid {
  const cells = def.map.map(r => mirror ? [...r].reverse() : [...r]);
  const w = cells[0].length, h = cells.length;
  let start: Cell = [0, 0], exit: Cell = [0, 0];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { if (cells[r][c] === 'S') start = [c, r]; else if (cells[r][c] === 'X') exit = [c, r]; }
  return { w, h, cells, start, exit };
}
export const at = (g: Grid, c: number, r: number): string => r < 0 || c < 0 || r >= g.h || c >= g.w ? '#' : g.cells[r][c];
export const solid = (g: Grid, c: number, r: number): boolean => SOLID.has(at(g, c, r));
export const opaque = (g: Grid, c: number, r: number): boolean => OPAQUE.has(at(g, c, r));
export const mid = (c: Cell): Pt => ({ x: c[0] + 0.5, z: c[1] + 0.5 });
export const cellOf = (x: number, z: number): Cell => [Math.floor(x), Math.floor(z)];

/** How far a look travels from (x, z) in a direction before something stops it. Starts beyond the square it begins in. */
export function cast(g: Grid, x: number, z: number, dx: number, dz: number, max: number): number {
  let c = Math.floor(x), r = Math.floor(z);
  const sc = dx > 0 ? 1 : -1, sr = dz > 0 ? 1 : -1;
  const tdx = dx === 0 ? Infinity : Math.abs(1 / dx), tdz = dz === 0 ? Infinity : Math.abs(1 / dz);
  let tx = dx === 0 ? Infinity : (dx > 0 ? c + 1 - x : x - c) * tdx, tz = dz === 0 ? Infinity : (dz > 0 ? r + 1 - z : z - r) * tdz, t = 0;
  for (let i = 0; i < 64; i++) {
    if (tx < tz) { t = tx; tx += tdx; c += sc; } else { t = tz; tz += tdz; r += sr; }
    if (t >= max) return max;
    if (opaque(g, c, r)) return t;
  }
  return max;
}
/** Can (ax, az) see the point (bx, bz)? The square the point is in never hides it by itself. */
export function sees(g: Grid, ax: number, az: number, bx: number, bz: number): boolean {
  const d = Math.hypot(bx - ax, bz - az); if (d < 1e-6) return true;
  const hit = cast(g, ax, az, (bx - ax) / d, (bz - az) / d, d);
  if (hit >= d - 1e-6) return true;
  const e = hit + 1e-4, c = Math.floor(ax + (bx - ax) / d * e), r = Math.floor(az + (bz - az) / d * e);
  return at(g, c, r) === '"' && c === Math.floor(bx) && r === Math.floor(bz);
}

/** Distance in steps from a square to everywhere it can walk to. */
export function flood(g: Grid, from: Cell, passable: (c: number, r: number) => boolean = (c, r) => !solid(g, c, r)): Int16Array {
  const d = new Int16Array(g.w * g.h).fill(-1), q: number[] = [from[1] * g.w + from[0]]; d[q[0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i] % g.w, r = (q[i] - c) / g.w;
    for (const [dc, dr] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nc = c + dc, nr = r + dr, k = nr * g.w + nc;
      if (nc < 0 || nr < 0 || nc >= g.w || nr >= g.h || d[k] >= 0 || !passable(nc, nr)) continue;
      d[k] = d[q[i]] + 1; q.push(k);
    }
  }
  return d;
}
/** Squares to walk through from a to b, not counting a. Prefers to keep going the same way. Empty if there is no way. */
export function route(g: Grid, a: Cell, b: Cell): Cell[] {
  const d = flood(g, b), out: Cell[] = []; let [c, r] = a, n = d[r * g.w + c], lc = 0, lr = 0;
  if (n < 0) return out;
  while (n > 0) {
    let best: Cell | null = null;
    for (const [dc, dr] of [[lc, lr], [0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (!dc && !dr) continue; const nc = c + dc, nr = r + dr;
      if (nc >= 0 && nr >= 0 && nc < g.w && nr < g.h && d[nr * g.w + nc] === n - 1) { best = [nc, nr]; lc = dc; lr = dr; break; }
    }
    if (!best) break; [c, r] = best; out.push(best); n--;
  }
  return out;
}
/** Is there room to walk in a straight line? */
export function clearWalk(g: Grid, a: Pt, b: Pt, rad = 0.26): boolean {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 1e-6) return true;
  const nx = -dz / d * rad, nz = dx / d * rad, n = Math.ceil(d / 0.2);
  for (let i = 0; i <= n; i++) { const x = a.x + dx * i / n, z = a.z + dz * i / n; for (const s of [-1, 0, 1]) if (solid(g, Math.floor(x + nx * s), Math.floor(z + nz * s))) return false; }
  return true;
}
/** Push a circle out of every solid square it overlaps. */
export function resolve(g: Grid, x: number, z: number, rad: number, shut: (c: number, r: number) => boolean = () => false): Pt {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false; const c0 = Math.floor(x), r0 = Math.floor(z);
    for (const [dc, dr] of [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const c = c0 + dc, r = r0 + dr; if (!solid(g, c, r) && !shut(c, r)) continue;
      const qx = Math.max(c, Math.min(x, c + 1)), qz = Math.max(r, Math.min(z, r + 1)), dx = x - qx, dz = z - qz, d2 = dx * dx + dz * dz;
      if (d2 >= rad * rad) continue; moved = true;
      if (d2 > 1e-10) { const d = Math.sqrt(d2); x += dx / d * (rad - d); z += dz / d * (rad - d); }
      else { const l = x - c, rr = c + 1 - x, n = z - r, f = r + 1 - z, m = Math.min(l, rr, n, f); if (m === l) x = c - rad; else if (m === rr) x = c + 1 + rad; else if (m === n) z = r - rad; else z = r + 1 + rad; }
    }
    if (!moved) break;
  }
  return { x, z };
}
