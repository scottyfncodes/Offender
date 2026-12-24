// Builds one room of the prison as a model on a plywood board: low walls so you can see in, and every
// thing in it made of the same clay, card and tin as the rest of the film.
import * as THREE from 'three';
import { Builder, Hand, LIT } from './handmade';
import type { Room } from '../sim/room';
import type { Wing } from '../content/rooms';
import { at, cast, opaque, solid, Grid } from '../sim/grid';
import { rng, Rng } from '../core/rng';

export const WALL_H = 1.15;
interface Theme { lo: string; trim: string; hi: string; floor: [string, string]; lamp: string; hemi: [string, string, number]; moon: [string, number]; base: number; }
export const THEMES: Record<Wing, Theme> = {
  block: { lo: 'wallLo', trim: 'wallTrim', hi: 'wallHi', floor: ['tileA', 'tileB'], lamp: '#ffc979', hemi: ['#6f88b8', '#3a3a48', 0.78], moon: ['#a9bfe8', 0.75], base: 0.05 },
  laundry: { lo: 'lauLo', trim: 'lauTrim', hi: 'lauHi', floor: ['lauA', 'lauB'], lamp: '#ffe0a8', hemi: ['#6f98b0', '#33434c', 0.68], moon: ['#a8d4e8', 0.7], base: 0.05 },
  works: { lo: 'wrkLo', trim: 'wrkTrim', hi: 'wrkHi', floor: ['wrkA', 'wrkB'], lamp: '#ffb35c', hemi: ['#7d86a8', '#4a3a34', 0.74], moon: ['#a9b6e0', 0.7], base: 0.05 },
  yard: { lo: 'yrdLo', trim: 'yrdTrim', hi: 'yrdHi', floor: ['yrdA', 'yrdB'], lamp: '#ffd690', hemi: ['#6a86c0', '#2f3a3a', 0.85], moon: ['#b4caff', 1.35], base: 0 },
  gate: { lo: 'gatLo', trim: 'gatTrim', hi: 'gatHi', floor: ['gatA', 'gatB'], lamp: '#ff9f5a', hemi: ['#7480b8', '#3a3040', 0.8], moon: ['#aebcf4', 0.95], base: 0.04 },
};

export interface Stage {
  root: THREE.Group; solids: Hand[]; door: THREE.Group; exitGlow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; exitLamp: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  soft: Map<string, THREE.Object3D>; lockers: Map<string, THREE.Object3D>; winch: THREE.Object3D | null; sheets: { mesh: THREE.Object3D; phase: number }[]; cams: THREE.Object3D[]; dispose(): void;
}

/** Lamp light and the dark of corners, worked out once: 8 texels to a square, stopped by whatever stops a look. */
function bakeLight(g: Grid, lamps: [number, number][], colour: THREE.Color, base: number): THREE.DataTexture {
  const K = 8, W = g.w * K, H = g.h * K, data = new Uint8Array(W * H * 4), R = 5.4;
  const lit = new Float32Array(W * H), shade = new Float32Array(W * H).fill(1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = (x + 0.5) / K, wz = (y + 0.5) / K, c = Math.floor(wx), r = Math.floor(wz); let v = base;
    if (!opaque(g, c, r) || at(g, c, r) === '"') for (const [lc, lr] of lamps) {
      const lx = lc + 0.5, lz = lr + 0.5, dx = wx - lx, dz = wz - lz, d = Math.hypot(dx, dz); if (d > R) continue;
      const f = 1 - d / R; let open = 0;
      if (d < 0.3) open = 1; else for (const o of [-0.16, 0, 0.16]) { const nx = -dz / d * o, nz = dx / d * o; if (cast(g, lx + nx, lz + nz, dx / d, dz / d, d) >= d - 0.12) open += 1 / 3; }
      v += open * f * f * 1.05;
    }
    lit[y * W + x] = v;
    if (!solid(g, c, r)) { let k = 1; for (let rr = r - 1; rr <= r + 1; rr++) for (let cc = c - 1; cc <= c + 1; cc++) if (solid(g, cc, rr) && at(g, cc, rr) !== '=') { const d = Math.hypot(wx - Math.max(cc, Math.min(wx, cc + 1)), wz - Math.max(rr, Math.min(wz, rr + 1))); k = Math.min(k, 0.42 + 0.58 * Math.min(1, d / 0.55)); } shade[y * W + x] = k; }
  }
  for (let i = 0; i < W * H; i++) { const v = Math.min(1, lit[i]) * 255; data[i * 4] = v * colour.r; data[i * 4 + 1] = v * colour.g; data[i * 4 + 2] = v * colour.b; data[i * 4 + 3] = shade[i] * 255; }
  const t = new THREE.DataTexture(data, W, H); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const near = (g: Grid, c: number, r: number, set: string) => set.includes(at(g, c, r));

export function buildStage(room: Room, wing: Wing, seed: number): Stage {
  const g = room.g, th = THEMES[wing], root = new THREE.Group(), b = new Builder([0, 0, 0], 0.012, seed % 97, 1), r = rng(seed ^ 0x77), solids: Hand[] = [];
  const outdoors = wing === 'yard' || (wing === 'gate' && room.def.id === 'wall');
  const soft = new Map<string, THREE.Object3D>(), lockers = new Map<string, THREE.Object3D>(), sheets: Stage['sheets'] = [], cams: THREE.Object3D[] = []; let winch: THREE.Object3D | null = null;
  const own = (x: number, z: number, f: (b: Builder) => void, cut = true): THREE.Group => { const o = new THREE.Group(); o.position.set(x, 0, z); const q = new Builder([0, 0, 0], 0.012, (x * 7 + z * 13) % 50, 1); f(q); for (const m of q.build(o).values()) { if (cut) { m.material.cut.value = 1; solids.push(m.material); } } root.add(o); return o; };
  const flat = (w: number, d: number, slot: string, x: number, z: number, y = 0.006, rot = 0) => b.add(new THREE.BoxGeometry(w, 0.012, d), slot, x, y, z, { part: 'floor', still: true, rot: [0, rot, 0] });

  // the board it all stands on
  b.box(g.w + 0.7, 0.24, g.h + 0.7, 'ply', g.w / 2, -0.24, g.h / 2, { part: 'board', r: 0.02, still: true });
  b.add(new THREE.BoxGeometry(g.w - 0.1, 0.1, g.h - 0.1), 'grate', g.w / 2, -0.09, g.h / 2, { part: 'board', still: true });

  const wallAt = (c: number, rr: number) => c >= 0 && rr >= 0 && c < g.w && rr < g.h && '#XS'.includes(g.cells[rr][c]) ;
  for (let rr = 0; rr < g.h; rr++) {
    // walls, in runs
    for (let c = 0; c < g.w;) {
      if (g.cells[rr][c] !== '#' && g.cells[rr][c] !== 'P') { c++; continue; }
      let e = c; while (e + 1 < g.w && (g.cells[rr][e + 1] === '#' || g.cells[rr][e + 1] === 'P')) e++;
      const w = e - c + 1, x = c + w / 2, z = rr + 0.5, seg = (y0: number, y1: number, slot: string, ex = 0) => b.add(new THREE.BoxGeometry(w + ex, y1 - y0, 1 + ex), slot, x, (y0 + y1) / 2, z, { part: 'walls', still: true });
      seg(0, 0.56, th.lo); seg(0.56, 0.62, th.trim, 0.025); seg(0.62, WALL_H - 0.05, th.hi); seg(WALL_H - 0.05, WALL_H, 'cap', 0.05);
      if (outdoors) for (let k = c; k <= e; k++) if (rr === 0 || rr === g.h - 1 || k === 0 || k === g.w - 1) { const along = rr === 0 || rr === g.h - 1; for (let q = 0; q < 2; q++) b.add(new THREE.TorusGeometry(0.13, 0.012, 4, 10), 'steel', k + (along ? 0.25 + q * 0.5 : 0.5), WALL_H + 0.12, rr + (along ? 0.5 : 0.25 + q * 0.5), { part: 'walls', rot: [0, along ? Math.PI / 2 : 0, 0], still: true }); }
      c = e + 1;
    }
    for (let c = 0; c < g.w; c++) {
      const ch = g.cells[rr][c], x = c + 0.5, z = rr + 0.5; if (ch === '#' || ch === 'P') { dressWall(b, g, c, rr, wing, r); if (ch === 'P') fuseBox(b, g, c, rr); continue; }
      // the floor: laid square by square, by hand
      const sl = outdoors ? th.floor[r.next() < 0.5 ? 0 : 1] : th.floor[(c + rr) % 2];
      b.add(new THREE.BoxGeometry(outdoors ? 1 : 0.975, 0.06, outdoors ? 1 : 0.975), sl, x, -0.03 + (outdoors ? 0 : (r.next() - 0.5) * 0.008), z, { part: 'floor', still: true });
      if (outdoors && r.next() < 0.25) for (let q = 0; q < 3; q++) b.add(new THREE.ConeGeometry(0.02, 0.1, 4), 'grassB', x + r.next() - 0.5, 0.04, z + r.next() - 0.5, { part: 'floor', still: true });
      switch (ch) {
        case '=': bars(b, g, c, rr); break;
        case 'c': tall(b, x, z, wing, r, g, c, rr); break;
        case 't': low(b, x, z, wing, r, g, c, rr); break;
        case 'L': {
          const south = !solid(g, c, rr + 1) ? 0 : !solid(g, c - 1, rr) ? -Math.PI / 2 : !solid(g, c + 1, rr) ? Math.PI / 2 : Math.PI;
          const o = own(x, z, q => { q.box(0.78, 1.18, 0.7, 'locker', 0, 0.6, 0, { r: 0.02 }); for (const s of [-1, 1]) { q.box(0.35, 1.06, 0.03, 'lockerDark', s * 0.185, 0.6, 0.355, { r: 0.01 }); for (let k = 0; k < 3; k++) q.box(0.2, 0.018, 0.012, 'fuseDark', s * 0.185, 0.98 - k * 0.05, 0.372, { r: 0, still: true }); q.box(0.025, 0.1, 0.03, 'chrome', s * 0.04, 0.6, 0.38, { r: 0.006 }); } q.box(0.8, 0.03, 0.72, 'chrome', 0, 1.2, 0, { r: 0.01 }); });
          o.rotation.y = south; lockers.set(`${c},${rr}`, o); break;
        }
        case 'W': {
          const o = own(x, z, q => { q.box(1, WALL_H, 0.96, 'crack', 0, WALL_H / 2, 0, { r: 0.03 });
            for (const s of [1, -1]) { for (const [px, py, l, a] of [[-0.12, 0.75, 0.42, 0.7], [0.1, 0.62, 0.36, -0.5], [0.02, 0.4, 0.4, 0.9], [-0.2, 0.42, 0.26, -0.8], [0.22, 0.85, 0.2, 0.4]] as number[][]) q.box(l, 0.022, 0.012, 'fuseDark', px, py, s * 0.485, { r: 0, rot: [0, 0, a], still: true }); q.ball(0.1, 'fuseDark', 0.02, 0.52, s * 0.44, { scale: [1.3, 1, 0.5], seg: 9 }); }
            for (const s of [1, -1]) for (const [px, py, l, a] of [[-0.1, 0.7, 0.42, 0.6], [0.12, 0.5, 0.36, -0.6]] as number[][]) q.box(0.012, 0.022, l, 'fuseDark', s * 0.505, py, px, { r: 0, rot: [a, 0, 0], still: true }); });
          for (let k = 0; k < 6; k++) b.ball(0.035 + r.next() * 0.03, 'crack', x + (r.next() - 0.5) * 1.1, 0.03, z + 0.62 + r.next() * 0.25, { seg: 6, part: 'floor' });
          soft.set(`${c},${rr}`, o); break;
        }
        case 'v': flat(0.78, 0.78, 'chrome', x, z, 0.012); flat(0.66, 0.66, 'fuseDark', x, z, 0.02); for (let k = 0; k < 4; k++) flat(0.66, 0.05, 'steel', x, z - 0.24 + k * 0.16, 0.028); break;
        case 'G': {
          const o = own(x, z, q => { q.box(0.9, 0.24, 0.8, 'stone', 0, 0.12, 0, { r: 0.03 }); q.cyl(0.24, 0.24, 0.6, 'steel', 0, 0.56, 0, { rot: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) q.box(0.08, 0.72, 0.34, 'fuseDark', s * 0.36, 0.5, 0, { r: 0.02 }); for (let k = 0; k < 5; k++) q.add(new THREE.TorusGeometry(0.25, 0.022, 5, 16), 'crateDark', -0.2 + k * 0.1, 0.56, 0, { rot: [0, Math.PI / 2, 0] }); });
          const wheel = new THREE.Group(); wheel.position.set(0, 0.62, 0.46); const wb = new Builder([0, 0, 0], 0.004, 2, 1); wb.add(new THREE.TorusGeometry(0.3, 0.035, 8, 22), 'red', 0, 0, 0); for (let k = 0; k < 3; k++) wb.box(0.58, 0.04, 0.03, 'red', 0, 0, 0, { rot: [0, 0, k * Math.PI / 3], r: 0.01 }); wb.build(wheel); o.add(wheel); winch = wheel; break;
        }
        case '"': {
          if (wing === 'laundry') {
            const slot = r.pick(['sheetA', 'sheetA', 'sheetB', 'sheetC']);
            const o = own(x, z, q => { const geo = new THREE.PlaneGeometry(0.94, 0.86, 10, 5), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i); p.setZ(i, Math.sin(u * 13 + c) * 0.045 * (1 - (v + 0.43) * 0.6)); } geo.computeVertexNormals(); const back = geo.clone(); back.index!.array.reverse(); back.computeVertexNormals(); q.add(geo, slot, 0, 0.68, 0.012); q.add(back, slot, 0, 0.68, -0.012); for (const s of [-1, 1]) q.box(0.03, 0.09, 0.05, 'peg', s * 0.34, 1.11, 0, { r: 0.008 }); q.cyl(0.008, 0.008, 1.0, 'fuseDark', 0, 1.12, 0, { rot: [0, 0, Math.PI / 2], seg: 5, still: true }); if (!near(g, c - 1, rr, '"')) q.cyl(0.022, 0.026, 1.16, 'crateDark', -0.48, 0.58, 0, { seg: 7 }); if (!near(g, c + 1, rr, '"')) q.cyl(0.022, 0.026, 1.16, 'crateDark', 0.48, 0.58, 0, { seg: 7 }); });
            sheets.push({ mesh: o, phase: c * 0.9 + rr });
          } else for (let k = 0; k < 15; k++) { const h = 0.42 + r.next() * 0.45, a = r.next() * 6.3; b.add(new THREE.ConeGeometry(0.05 + r.next() * 0.03, h, 4), r.pick(['grassA', 'grassB', 'grassA', 'grassC']), x + (r.next() - 0.5) * 0.95, h / 2 - 0.02, z + (r.next() - 0.5) * 0.95, { part: 'grass', rot: [Math.sin(a) * 0.24, a, Math.cos(a) * 0.24], still: true }); }
          break;
        }
        case ',': { const w = wing === 'works' ? 'dust' : wing === 'laundry' ? 'water' : 'gravel';
          if (w === 'water') b.add(new THREE.CylinderGeometry(0.44 + r.next() * 0.12, 0.5, 0.014, 14), 'water', x, 0.008, z, { part: 'floor', scale: [1.1, 1, 0.85], rot: [0, r.next() * 3, 0] });
          else { for (let k = 0; k < 17; k++) b.add(new THREE.TetrahedronGeometry(0.04 + r.next() * 0.045), w, x + r.next() - 0.5, 0.018, z + r.next() - 0.5, { part: 'floor', rot: [r.next() * 3, r.next() * 3, 0], still: true }); flat(1, 1, w === 'dust' ? 'wrkA' : 'stone', x, z, 0.004); }
          break; }
      }
      if (!solid(g, c, rr) && ch === '.' && r.next() < 0.05 && !outdoors) flat(0.2, 0.14, 'paper', x + r.next() * 0.4 - 0.2, z, 0.008, r.next() * 3);
    }
  }
  // the way out: a doorway in the wall, a door that lifts, and a lamp that says whether it will
  const [ec, er] = g.exit, ex = ec + 0.5, ez = er + 0.5;
  for (const s of [-1, 1]) b.box(0.14, WALL_H + 0.22, 1.02, 'door', ex + s * 0.5, (WALL_H + 0.22) / 2, ez, { part: 'frame', r: 0.02 });
  b.box(1.16, 0.16, 0.34, 'door', ex, WALL_H + 0.24, ez + 0.36, { part: 'frame', r: 0.02 });
  for (let k = 0; k < 6; k++) b.box(0.1, 0.012, 0.09, k % 2 ? 'fuseDark' : 'fuse', ex - 0.42 + k * 0.17, WALL_H + 0.24, ez + 0.535, { part: 'frame', r: 0, rot: [0, 0, 0.5], still: true });
  const [sc, sr] = g.start; flat(0.86, 0.5, 'crateDark', sc + 0.5, sr + 0.35, 0.01);
  const door = new THREE.Group(); door.position.set(ex, 0, ez + 0.2); const db = new Builder([0, 0, 0], 0.006, 5, 1); for (let k = 0; k < 5; k++) db.cyl(0.032, 0.032, 1.12, 'steel', -0.36 + k * 0.18, 0.56, 0, { seg: 8 }); for (const y of [0.12, 0.6, 1.06]) db.box(0.9, 0.06, 0.07, 'steel', 0, y, 0, { r: 0.01 }); db.box(0.2, 0.2, 0.09, 'fuse', 0.2, 0.6, 0.02, { r: 0.02 }); db.build(door); root.add(door);
  const exitGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: softTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); exitGlow.rotation.x = -Math.PI / 2; exitGlow.position.set(ex, 0.025, ez + 0.9); root.add(exitGlow);
  const exitLamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); exitLamp.position.set(ex, WALL_H + 0.42, ez + 0.4); root.add(exitLamp);
  for (const c of room.cams) { const o = own(c.x - Math.sin(c.face) * 0.3, c.z - Math.cos(c.face) * 0.3, q => { q.box(0.17, 0.15, 0.3, 'white', 0, 1.22, 0.06, { r: 0.025 }); q.cyl(0.055, 0.06, 0.07, 'fuseDark', 0, 1.22, 0.24, { rot: [Math.PI / 2, 0, 0], seg: 12 }); q.cyl(0.02, 0.02, 0.2, 'steel', 0, 1.08, -0.02, { seg: 6 }); q.ball(0.018, 'red', 0.05, 1.31, 0.12, { seg: 6 }); }, false); cams.push(o); }

  const parts = b.build(root);
  for (const [k, m] of parts) { if (k === 'walls' || k === 'tall' || k === 'bars' || k === 'grass' || k === 'dress') { m.material.cut.value = 1; solids.push(m.material); } if (k === 'floor' || k === 'board') m.castShadow = false; m.matrixAutoUpdate = false; }
  const lamps: [number, number][] = []; for (let rr = 0; rr < g.h; rr++) for (let c = 0; c < g.w; c++) if (g.cells[rr][c] === 'o') lamps.push([c, rr]);
  const map = bakeLight(g, lamps, new THREE.Color(th.lamp), th.base); LIT.uLamp.value = map; LIT.uLampBox.value.set(0, 0, g.w, g.h); LIT.uLampK.value = 1;
  void wallAt;
  return { root, solids, door, exitGlow, exitLamp, soft, lockers, winch, sheets, cams, dispose() { map.dispose(); root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); } };
}

function bars(b: Builder, g: Grid, c: number, r: number): void {
  const wide = near(g, c - 1, r, '=#') || near(g, c + 1, r, '=#'), deep = near(g, c, r - 1, '=#') || near(g, c, r + 1, '=#'), x = c + 0.5, z = r + 0.5, o = { part: 'bars', seg: 6 };
  const l = near(g, c - 1, r, '=#') ? -0.5 : 0, rr = near(g, c + 1, r, '=#') ? 0.5 : 0, u = near(g, c, r - 1, '=#') ? -0.5 : 0, d = near(g, c, r + 1, '=#') ? 0.5 : 0;
  if (wide) { for (let k = l + 0.1; k < rr; k += 0.2) b.cyl(0.024, 0.024, WALL_H, 'bars', x + k, WALL_H / 2, z, o); for (const y of [0.08, 0.6, WALL_H]) b.box(rr - l, 0.055, 0.06, 'barsPlate', x + (l + rr) / 2, y, z, { part: 'bars', r: 0 }); }
  if (deep) { for (let k = u + 0.1; k < d; k += 0.2) b.cyl(0.024, 0.024, WALL_H, 'bars', x, WALL_H / 2, z + k, o); for (const y of [0.08, 0.6, WALL_H]) b.box(0.06, 0.055, d - u, 'barsPlate', x, y, z + (u + d) / 2, { part: 'bars', r: 0 }); }
  if ((wide && deep) || (l === 0) !== (rr === 0) || (u === 0) !== (d === 0)) b.box(0.13, WALL_H + 0.06, 0.13, 'barsPlate', x, WALL_H / 2, z, { part: 'bars', r: 0.015 });
}
function tall(b: Builder, x: number, z: number, wing: Wing, r: Rng, g: Grid, c: number, rr: number): void {
  const p = 'tall', face = !solid(g, c, rr + 1);
  const crate = (w: number, h: number, y: number, cx: number, cz: number, rot: number) => { b.box(w, h, w, 'crate', cx, y + h / 2, cz, { part: p, r: 0.02, rot: [0, rot, 0] }); for (const yy of [0.06, h - 0.06]) b.box(w + 0.03, 0.08, w + 0.03, 'crateDark', cx, y + yy, cz, { part: p, r: 0.01, rot: [0, rot, 0] }); if (face) b.box(w * 1.15, 0.07, 0.02, 'crateDark', cx + Math.sin(rot) * w / 2, y + h / 2, cz + w / 2 + 0.005, { part: p, r: 0, rot: [0, rot, 0.75] }); };
  if (wing === 'laundry') {
    b.box(0.94, 0.98, 0.9, 'white', x, 0.49, z, { part: p, r: 0.05 }); b.box(0.88, 0.12, 0.03, 'lauLo', x, 0.89, z + 0.45, { part: p, r: 0.01 });
    if (face) { b.add(new THREE.TorusGeometry(0.25, 0.04, 8, 20), 'chrome', x, 0.46, z + 0.46, { part: p }); b.add(new THREE.CylinderGeometry(0.23, 0.23, 0.03, 18), r.pick(['glass', 'lauLo', 'sheetC']), x, 0.46, z + 0.455, { part: p, rot: [Math.PI / 2, 0, 0] }); b.cyl(0.035, 0.035, 0.03, 'red', x + 0.3, 0.89, z + 0.47, { part: p, rot: [Math.PI / 2, 0, 0], seg: 8 }); b.cyl(0.028, 0.028, 0.03, 'fuseDark', x + 0.18, 0.89, z + 0.47, { part: p, rot: [Math.PI / 2, 0, 0], seg: 8 }); }
    if (r.next() < 0.5) { b.box(0.5, 0.13, 0.4, r.pick(['sheetA', 'sheetB', 'sheetC']), x, 1.05, z, { part: p, r: 0.05, rot: [0, r.next() - 0.5, 0] }); if (r.next() < 0.5) b.box(0.44, 0.1, 0.36, r.pick(['sheetB', 'sheetC', 'blanket2']), x, 1.16, z, { part: p, r: 0.04, rot: [0, r.next() - 0.5, 0] }); }
  } else if (wing === 'yard') {
    b.cyl(0.4, 0.36, 0.98, 'barrel', x, 0.49, z, { part: p, seg: 16 }); for (const y of [0.16, 0.5, 0.86]) b.cyl(0.415, 0.415, 0.06, 'barrelHoop', x, y, z, { part: p, seg: 16 }); b.cyl(0.34, 0.34, 0.03, 'fuseDark', x, 0.985, z, { part: p, seg: 14 });
  } else if (wing === 'gate') {
    b.box(0.96, 0.6, 0.92, 'stone', x, 0.3, z, { part: p, r: 0.05 }); b.box(0.9, 0.5, 0.84, 'gatHi', x + (r.next() - 0.5) * 0.06, 0.84, z, { part: p, r: 0.05, rot: [0, (r.next() - 0.5) * 0.16, 0] }); if (face && r.next() < 0.6) for (let k = 0; k < 4; k++) b.box(0.13, 0.11, 0.012, k % 2 ? 'fuseDark' : 'fuse', x - 0.24 + k * 0.16, 0.42, z + 0.466, { part: p, r: 0, rot: [0, 0, 0.6], still: true });
  } else if (wing === 'block' && r.next() < 0.55) {                      // a filing cabinet. The prison runs on them
    b.box(0.86, 1.12, 0.8, 'steel', x, 0.56, z, { part: p, r: 0.02 }); if (face) for (const y of [0.2, 0.56, 0.92]) { b.box(0.76, 0.31, 0.03, 'chrome', x, y, z + 0.405, { part: p, r: 0.01 }); b.box(0.2, 0.03, 0.04, 'fuseDark', x, y + 0.03, z + 0.43, { part: p, r: 0.01 }); b.box(0.14, 0.07, 0.012, 'paper', x, y + 0.1, z + 0.425, { part: p, r: 0, still: true }); }
    if (r.next() < 0.6) { b.box(0.34, 0.08, 0.44, 'paper', x + 0.1, 1.16, z, { part: p, r: 0.01, rot: [0, r.next(), 0] }); b.box(0.32, 0.05, 0.42, 'card1', x + 0.1, 1.22, z, { part: p, r: 0.01, rot: [0, r.next(), 0] }); }
  } else { const w = 0.82 + r.next() * 0.1; crate(w, w * 0.86, 0, x, z, (r.next() - 0.5) * 0.2); if (r.next() < 0.7) crate(0.5, 0.4, w * 0.86, x + (r.next() - 0.5) * 0.24, z + (r.next() - 0.5) * 0.2, r.next()); }
}
function low(b: Builder, x: number, z: number, wing: Wing, r: Rng, g: Grid, c: number, rr: number): void {
  const p = 'props', L = near(g, c - 1, rr, 't'), R = near(g, c + 1, rr, 't'), U = near(g, c, rr - 1, 't'), D = near(g, c, rr + 1, 't');
  if (wing === 'block' && !L && !R) {                                     // a bunk, made the way they have to be made
    const foot = !D; b.box(0.9, 0.08, 1, 'steel', x, 0.26, z, { part: p, r: 0.01 }); b.box(0.84, 0.15, 1, foot ? 'blanket' : 'mattress', x, 0.36, z, { part: p, r: 0.05 }); if (!U) b.box(0.6, 0.12, 0.34, 'pillow', x, 0.48, z - 0.24, { part: p, r: 0.05 }); else b.box(0.86, 0.17, 0.1, 'blanketStripe', x, 0.37, z - 0.3, { part: p, r: 0.03 });
    for (const s of [-1, 1]) b.cyl(0.03, 0.03, 0.26, 'steel', x + s * 0.4, 0.13, z + (foot ? 0.44 : -0.44), { part: p, seg: 6 }); return;
  }
  if (wing === 'yard') { b.box(1.0, 0.07, 0.62, 'crate', x, 0.38, z, { part: p, r: 0.015 }); for (const s of [-1, 1]) b.box(0.08, 0.36, 0.5, 'crateDark', x + s * 0.36, 0.18, z, { part: p, r: 0.01 }); return; }
  const top = wing === 'works' ? 'crateDark' : 'wood'; b.box(1.0 + (L ? 0 : -0.06) , 0.08, 0.98, top, x + (L && !R ? -0.02 : R && !L ? 0.02 : 0), 0.52, z, { part: p, r: 0.015 });
  for (const [sx, sz, no] of [[-1, -1, L || U], [1, -1, R || U], [-1, 1, L || D], [1, 1, R || D]] as [number, number, boolean][]) if (!no) b.box(0.09, 0.5, 0.09, 'woodDark', x + sx * 0.4, 0.25, z + sz * 0.4, { part: p, r: 0.01 });
  const k = r.next(), y = 0.56;
  if (wing === 'works') { if (k < 0.4) { b.box(0.2, 0.18, 0.3, 'steel', x, y + 0.09, z, { part: p, r: 0.02 }); b.cyl(0.02, 0.02, 0.34, 'chrome', x, y + 0.12, z + 0.2, { part: p, rot: [0, 0, Math.PI / 2], seg: 6 }); } else if (k < 0.8) { b.cyl(0.13, 0.11, 0.18, 'red', x + 0.1, y + 0.09, z, { part: p, seg: 12 }); b.box(0.5, 0.03, 0.12, 'crate', x - 0.05, y + 0.02, z + 0.28, { part: p, r: 0.005, rot: [0, 0.3, 0] }); } }
  else if (k < 0.3) { b.cyl(0.055, 0.05, 0.11, 'mug', x + 0.12, y + 0.055, z - 0.1, { part: p, seg: 12 }); b.cyl(0.048, 0.048, 0.01, 'tea', x + 0.12, y + 0.108, z - 0.1, { part: p, seg: 12 }); }
  else if (k < 0.55) for (let q = 0; q < 6; q++) b.box(0.11, 0.008, 0.16, q % 2 ? 'paper' : 'card4', x - 0.2 + q * 0.07, y + 0.005 + q * 0.004, z + (r.next() - 0.5) * 0.3, { part: p, r: 0, rot: [0, r.next() * 2, 0], still: true });
  else if (k < 0.75) { b.cyl(0.17, 0.15, 0.02, 'plate', x, y + 0.012, z, { part: p, seg: 16 }); b.cyl(0.08, 0.09, 0.06, 'pastry', x, y + 0.04, z, { part: p, seg: 12 }); }
  else if (k < 0.9) { b.box(0.4, 0.025, 0.4, 'chess', x, y + 0.012, z, { part: p, r: 0.004 }); for (let q = 0; q < 5; q++) b.cyl(0.02, 0.03, 0.09, q % 2 ? 'fuseDark' : 'paper', x + (r.next() - 0.5) * 0.3, y + 0.07, z + (r.next() - 0.5) * 0.3, { part: p, seg: 8 }); }
}
/** Things on walls, on the side that faces the lens. */
function dressWall(b: Builder, g: Grid, c: number, r: number, wing: Wing, q: Rng): void {
  if (r + 1 >= g.h || solid(g, c, r + 1) || at(g, c, r + 1) === '#' || at(g, c, r) === 'P') return;
  const x = c + 0.5, z = r + 1.012, k = q.next(), o = { part: 'dress' };
  if (k < 0.13) { b.box(0.36, 0.46, 0.014, 'paper', x, 0.82, z, { ...o, r: 0.002, rot: [0, 0, (q.next() - 0.5) * 0.12] }); b.box(0.28, 0.07, 0.016, 'red', x, 0.95, z + 0.002, { ...o, r: 0, still: true }); for (let i = 0; i < 3; i++) b.box(0.24, 0.02, 0.016, 'ink', x, 0.84 - i * 0.06, z + 0.002, { ...o, r: 0, still: true }); }
  else if (k < 0.2) { b.box(0.44, 0.56, 0.014, 'posterSky', x, 0.78, z, { ...o, r: 0.002 }); b.add(new THREE.CircleGeometry(0.1, 16), 'posterSun', x + 0.06, 0.88, z + 0.012, { ...o, still: true }); b.box(0.44, 0.17, 0.018, 'posterHill', x, 0.6, z, { ...o, r: 0 }); }
  else if (k < 0.34 && wing !== 'yard') { for (let i = 0; i < 5; i++) b.box(0.07, 0.36, 0.09, 'white', x - 0.24 + i * 0.12, 0.24, z + 0.05, { ...o, r: 0.02 }); b.cyl(0.018, 0.018, 0.62, 'chrome', x, 0.09, z + 0.05, { ...o, rot: [0, 0, Math.PI / 2], seg: 6 }); }
  else if (k < 0.5 && (wing === 'laundry' || wing === 'works')) { b.cyl(0.045, 0.045, 1.0, wing === 'works' ? 'barrel' : 'chrome', x, 0.95, z + 0.06, { ...o, rot: [0, 0, Math.PI / 2], seg: 8 }); b.cyl(0.03, 0.03, 0.9, 'peg', x + 0.2, 0.45, z + 0.05, { ...o, seg: 8 }); b.add(new THREE.TorusGeometry(0.07, 0.016, 6, 12), 'red', x + 0.2, 0.6, z + 0.11, o); }
  else if (k < 0.57) { b.cyl(0.16, 0.16, 0.05, 'white', x, 0.86, z + 0.02, { ...o, rot: [Math.PI / 2, 0, 0], seg: 18 }); b.box(0.014, 0.1, 0.01, 'ink', x, 0.9, z + 0.05, { ...o, r: 0, still: true }); b.box(0.08, 0.014, 0.01, 'ink', x + 0.035, 0.86, z + 0.05, { ...o, r: 0, still: true }); }
  else if (k < 0.64) { b.cyl(0.075, 0.075, 0.34, 'red', x, 0.34, z + 0.08, { ...o, seg: 12 }); b.cyl(0.03, 0.05, 0.08, 'fuseDark', x, 0.55, z + 0.08, { ...o, seg: 8 }); }
  else if (k < 0.7 && wing === 'block') for (let i = 0; i < 9; i++) b.box(0.012, 0.13, 0.008, 'ink', x - 0.3 + i * 0.055 + (i > 4 ? 0.05 : 0), 0.78, z, { ...o, r: 0, rot: [0, 0, i === 4 ? 1.1 : 0.06], still: true });
}
function fuseBox(b: Builder, g: Grid, c: number, r: number): void {
  const x = c + 0.5, z = r + 0.5, [dx, dz] = !solid(g, c, r + 1) ? [0, 1] : !solid(g, c - 1, r) ? [-1, 0] : !solid(g, c + 1, r) ? [1, 0] : [0, -1], rot = Math.atan2(dx, dz), o = { part: 'dress', rot: [0, rot, 0] as [number, number, number] }, px = x + dx * 0.55, pz = z + dz * 0.55;
  b.box(0.5, 0.66, 0.16, 'fuse', px, 0.66, pz, { ...o, r: 0.02 }); b.box(0.5, 0.4, 0.5, 'fuse', x, WALL_H + 0.1, z, { ...o, r: 0.03 }); b.box(0.07, 0.24, 0.05, 'red', px + dx * 0.1, 0.72, pz + dz * 0.1, { part: 'dress', r: 0.01, rot: [0, rot, 0.4] }); b.box(0.24, 0.05, 0.02, 'fuseDark', x, WALL_H + 0.31, z, { ...o, r: 0, still: true });
}

let soft: THREE.CanvasTexture | null = null;
/** A soft round glow, used for every light that has no edge. */
export function softTex(): THREE.CanvasTexture {
  if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.3, 'rgba(255,255,255,.45)'); l.addColorStop(0.65, 'rgba(255,255,255,.1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); return soft = new THREE.CanvasTexture(c);
}
