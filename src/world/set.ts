// The set: Norman's cell on C Block and the corridor outside it. Built once, from shapes, the way a
// model-maker would: walls, ironwork, a bed, a desk, and then the things that make it his.
import * as THREE from 'three';
import { Builder } from './handmade';
import { CELL, DOOR, WINDOW, CORRIDOR } from '../content/layout';

const DADO = 1.15;

export interface CellSet {
  root: THREE.Group;
  parts: Map<string, THREE.Mesh<THREE.BufferGeometry, any>>;
  door: THREE.Mesh;
  sky: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  lampGlow: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  corridorGlow: THREE.MeshBasicMaterial;
  waltGlow: THREE.MeshBasicMaterial;
  endGlow: THREE.MeshBasicMaterial;
  plant: THREE.Group;
  radio: THREE.Object3D;
  /** The corridor's light tubes: they go with its ceiling when that steps aside. */
  tubes: THREE.Group;
}

/** A plant in a pot. Returned as its own little group so it can perk up when watered. */
function plantInto(b: Builder, part: string): void {
  b.cyl(0.1, 0.075, 0.15, 'pot', 0, 0.075, 0, { part });
  b.cyl(0.108, 0.108, 0.03, 'pot', 0, 0.15, 0, { part });
  b.cyl(0.092, 0.092, 0.01, 'soil', 0, 0.166, 0, { part });
  ([[0, 0.3, 0.02, 1.2, -0.9, 0.2], [-0.11, 0.24, 0.04, 1.05, -0.5, 0.9], [0.12, 0.26, 0.02, 1.1, -0.6, -0.8], [0.02, 0.22, 0.12, 0.95, 0.5, 0.1],
    [-0.07, 0.36, -0.04, 0.9, -1.2, 0.5], [0.09, 0.38, -0.02, 0.85, -1.1, -0.4], [0.0, 0.44, 0.0, 0.7, -1.4, 0.1]] as number[][]).forEach(([dx, dy, dz, k, rx, rz]) =>
    b.ball(0.075, 'leaf', dx, dy, dz, { part, scale: [k, k * 0.4, k * 1.45], rot: [rx, rz * 2.2, rz], seg: 14 }));
  for (const [dx, dy] of [[0, 0.24], [-0.05, 0.2], [0.05, 0.22]]) b.cyl(0.006, 0.006, 0.14, 'leafDark', dx, dy, 0, { part, seg: 6 });
}

export function mugInto(b: Builder, x: number, y: number, z: number, o: { part?: string; s?: number } = {}): void {
  const s = o.s ?? 1, part = o.part;
  b.cyl(0.047 * s, 0.042 * s, 0.09 * s, 'mug', x, y + 0.045 * s, z, { part });
  b.cyl(0.0475 * s, 0.0475 * s, 0.014 * s, 'mugBand', x, y + 0.058 * s, z, { part });
  b.cyl(0.04 * s, 0.04 * s, 0.004 * s, 'tea', x, y + 0.088 * s, z, { part });
  b.add(new THREE.TorusGeometry(0.026 * s, 0.008 * s, 6, 12, Math.PI), 'mug', x + 0.047 * s, y + 0.045 * s, z, { part, rot: [0, 0, -Math.PI / 2] });
}

export function buildSet(skyMap: THREE.Texture): CellSet {
  const root = new THREE.Group();
  const b = new Builder();

  const wall = (part: string, axis: 'x' | 'z', c: number, u0: number, u1: number, v0: number, v1: number, t = 0.2, slots = ['wallLo', 'wallTrim', 'wallHi']) => {
    const seg = (a: number, bb: number, slot: string, extra = 0) => {
      if (bb - a < 1e-4) return;
      const w = u1 - u0, h = bb - a;
      b.add(new THREE.BoxGeometry(axis === 'x' ? t + extra : w, h, axis === 'x' ? w : t + extra), slot, axis === 'x' ? c : (u0 + u1) / 2, (a + bb) / 2, axis === 'x' ? (u0 + u1) / 2 : c, { part, still: true });
    };
    seg(v0, Math.min(v1, DADO), slots[0]);
    seg(Math.max(v0, DADO), Math.min(v1, DADO + 0.07), slots[1], 0.014);
    seg(Math.max(v0, DADO + 0.07), v1, slots[2]);
  };
  const bars = (part: string, zc: number, x0: number, x1: number, y1 = 2.9) => {
    const n = Math.max(1, Math.round((x1 - x0) / 0.16));
    for (let i = 0; i <= n; i++) b.cyl(0.019, 0.019, y1, 'bars', x0 + (x1 - x0) * i / n, y1 / 2, zc, { part, seg: 8 });
    for (const y of [0.1, 1.18, 2.25, y1 - 0.06]) b.box(x1 - x0 + 0.06, 0.07, 0.06, 'bars', (x0 + x1) / 2, y, zc, { part, r: 0.012 });
  };
  const doorFrame = (part: string, zc: number, d0: number, d1: number) => {
    for (const x of [d0, d1]) b.box(0.07, 2.3, 0.075, 'bars', x, 1.15, zc + 0.012, { part, r: 0.012 });
    b.box(d1 - d0 + 0.07, 0.08, 0.075, 'bars', (d0 + d1) / 2, 2.3, zc + 0.012, { part, r: 0.012 });
    b.box(0.16, 0.24, 0.085, 'barsPlate', d0 + 0.02, 1.12, zc + 0.02, { part, r: 0.02 });
  };
  const H = CELL.h;

  // ---- the cell's shell
  b.add(new THREE.BoxGeometry(2.8, 0.2, 3.7), 'floor', 0, -0.1, 0.05, { part: 'floor', still: true });
  wall('wallL', 'x', -1.4, -1.9, 1.9, 0, H);
  wall('wallR', 'x', 1.4, -1.9, 1.9, 0, H);
  wall('wallBack', 'z', -1.8, -1.3, WINDOW.x0, 0, H);
  wall('wallBack', 'z', -1.8, WINDOW.x1, 1.3, 0, H);
  wall('wallBack', 'z', -1.8, WINDOW.x0, WINDOW.x1, 0, WINDOW.y0);
  wall('wallBack', 'z', -1.8, WINDOW.x0, WINDOW.x1, WINDOW.y1, H);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) b.cyl(0.02, 0.02, WINDOW.y1 - WINDOW.y0, 'bars', x, (WINDOW.y0 + WINDOW.y1) / 2, -1.82, { part: 'wallBack', seg: 8 });
  b.box(1.12, 0.06, 0.34, 'sill', 0, WINDOW.y0 - 0.03, -1.66, { part: 'wallBack', r: 0.015 });
  b.add(new THREE.BoxGeometry(2.8, 0.2, 3.8), 'ceiling', 0, H + 0.1, 0, { part: 'ceiling', still: true });
  bars('front', DOOR.z, -1.3, DOOR.x0 - 0.04);
  bars('front', DOOR.z, DOOR.x1 + 0.04, 1.3);
  b.box(2.6, 0.07, 0.06, 'bars', 0, H - 0.06, DOOR.z, { part: 'front', r: 0.012 });
  b.box(1.0, 0.09, 0.07, 'bars', (DOOR.x0 + DOOR.x1) / 2, 2.36, DOOR.z, { part: 'front', r: 0.012 });       // the rail the door hangs from
  bars('door', DOOR.z + 0.07, DOOR.x0 + 0.03, DOOR.x1 - 0.03, 2.3);
  doorFrame('door', DOOR.z + 0.07, DOOR.x0, DOOR.x1);

  // ---- corridor
  b.add(new THREE.BoxGeometry(14.2, 0.2, 2.6), 'corrFloor', 0, -0.1, 3.1, { part: 'corridor', still: true });
  for (const z of [2.2, 4.0]) b.add(new THREE.BoxGeometry(13.8, 0.012, 0.09), 'line', 0, 0.004, z, { part: 'corridor', still: true });
  b.add(new THREE.BoxGeometry(14.2, 0.2, 2.6), 'ceiling', 0, H + 0.1, 3.1, { part: 'corrCeil', still: true });
  for (const x of [-3.4, 0.4, 4.2]) b.box(1.3, 0.07, 0.26, 'fixture', x, H - 0.04, 3.1, { part: 'corrCeil', r: 0.02 });
  // our side of the block: the fronts of the neighbouring cells, and the dark behind them
  for (const cx of [-5.6, -2.8, 2.8, 5.6]) { bars('sideFront', DOOR.z, cx - 1.3, cx + 1.3); b.add(new THREE.BoxGeometry(2.8, 0.2, 3.7), 'floor', cx, -0.1, 0.05, { part: 'sideFront', still: true }); b.add(new THREE.BoxGeometry(2.8, 0.2, 3.8), 'ceiling', cx, H + 0.1, 0, { part: 'sideCeil', still: true }); }
  for (const px of [-7.0, -4.2, 4.2, 7.0]) wall('sideFront', 'x', px, -1.9, 1.9, 0, H);
  wall('sideFront', 'z', -1.8, -7, -1.5, 0, H, 0.2, ['dark', 'dark', 'dark']);
  wall('sideFront', 'z', -1.8, 1.5, 7, 0, H, 0.2, ['dark', 'dark', 'dark']);
  // across the corridor
  for (const cx of [-5.6, -2.8, 0, 2.8, 5.6]) bars('opp', 4.4, cx - 1.3, cx + 1.3);
  doorFrame('opp', 4.4, -0.55, 0.45);
  for (const px of [-7.0, -4.2, -1.4, 1.4, 4.2, 7.0]) wall('opp', 'x', px, 4.3, 8.0, 0, H);
  wall('opp', 'z', 8.0, -7, 7, 0, H);
  b.add(new THREE.BoxGeometry(14.2, 0.2, 3.8), 'floor', 0, -0.1, 6.2, { part: 'opp', still: true });
  b.add(new THREE.BoxGeometry(14.2, 0.2, 3.8), 'ceiling', 0, H + 0.1, 6.2, { part: 'opp', still: true });
  // the ends of the corridor: a wall, a steel door, a notice nobody reads
  for (const ex of [CORRIDOR.x0 - 0.1, CORRIDOR.x1 + 0.1]) {
    const sx = ex > 0 ? -1 : 1;
    wall('corrEnd', 'x', ex, 1.7, 4.5, 0, H);
    b.box(0.08, 2.1, 1.0, 'steel', ex + sx * 0.12, 1.05, 3.1, { part: 'corrEnd', r: 0.02 });
    b.box(0.02, 0.24, 0.5, 'paper', ex + sx * 0.11, 1.75, 2.3, { part: 'corrEnd', r: 0.002 });
  }

  // ---- Walt's cell: a bed, a great many books, a chessboard he plays against himself
  b.part = 'walt';
  b.box(0.85, 0.07, 1.9, 'steel', 0.85, 0.34, 6.6);
  b.box(0.8, 0.15, 1.85, 'mattress', 0.85, 0.44, 6.6, { r: 0.05 });
  b.box(0.82, 0.17, 1.0, 'blanket2', 0.85, 0.455, 7.0, { r: 0.06 });
  for (const y of [1.5, 1.9]) b.box(0.24, 0.04, 1.6, 'wood', 1.2, y, 6.4);
  const cols = ['book1', 'book2', 'book3', 'book4', 'book2', 'book1', 'book3', 'book4', 'book1', 'book3'];
  cols.forEach((s, i) => { b.box(0.16, 0.2 + (i % 3) * 0.03, 0.055, s, 1.2, 1.62 + (i % 3) * 0.015, 5.72 + i * 0.075, { r: 0.006 }); b.box(0.16, 0.22 - (i % 2) * 0.03, 0.055, cols[(i + 3) % 10], 1.2, 2.03 - (i % 2) * 0.015, 5.72 + i * 0.075, { r: 0.006 }); });
  b.cyl(0.2, 0.2, 0.5, 'wood', -0.55, 0.25, 5.6);
  b.box(0.36, 0.03, 0.36, 'chess', -0.55, 0.515, 5.6, { r: 0.005 });
  for (const [x, z] of [[-0.62, 5.55], [-0.5, 5.66], [-0.47, 5.5]]) b.cyl(0.022, 0.03, 0.09, 'paper', x, 0.575, z, { seg: 8 });
  b.cyl(0.16, 0.24, 0.2, 'paperShade', -1.05, 2.36, 6.3);

  // ---- Norman's things
  b.part = 'props';
  b.box(0.88, 0.07, 1.92, 'steel', -0.84, 0.34, -0.72);
  for (const [x, z] of [[-1.24, -1.64], [-0.44, -1.64], [-1.24, 0.2], [-0.44, 0.2]]) b.cyl(0.03, 0.03, 0.34, 'steel', x, 0.17, z, { seg: 8 });
  b.box(0.84, 0.16, 1.88, 'mattress', -0.84, 0.445, -0.72, { r: 0.06 });
  b.box(0.86, 0.18, 1.12, 'blanket', -0.84, 0.46, -0.33, { r: 0.07 });
  b.box(0.865, 0.185, 0.1, 'blanketStripe', -0.84, 0.46, -0.72, { r: 0.04 });
  b.box(0.865, 0.185, 0.05, 'blanketStripe', -0.84, 0.46, -0.6, { r: 0.02 });
  b.box(0.6, 0.15, 0.4, 'pillow', -0.86, 0.6, -1.4, { r: 0.07, rot: [0.08, 0, 0] });
  // shelf over the bed: his books, a snow globe; the radio and the Book of Freedom are their own things
  b.part = 'onL';
  b.box(0.24, 0.04, 1.15, 'wood', -1.18, 1.52, -0.75, { r: 0.008 });
  for (const z of [-1.2, -0.3]) b.box(0.2, 0.16, 0.03, 'woodDark', -1.2, 1.43, z, { r: 0.004 });
  ([['book1', 0.25], ['book2', 0.21], ['book3', 0.23], ['book4', 0.19]] as [string, number][]).forEach(([s, h], i) => b.box(0.16, h, 0.05, s, -1.18, 1.54 + h / 2, -1.22 + i * 0.062, { r: 0.006, rot: [0, 0, (i - 1.5) * 0.02] }));
  b.box(0.17, 0.26, 0.07, 'bookFreedom', -1.17, 1.67, -0.93, { r: 0.008, rot: [0.22, 0, 0] });
  b.cyl(0.075, 0.085, 0.04, 'woodDark', -1.17, 1.56, -0.68);
  b.ball(0.075, 'glass', -1.17, 1.645, -0.68);
  // a travel poster by the door
  b.box(0.02, 0.78, 0.56, 'posterSky', -1.29, 1.72, 0.9, { r: 0.002 });
  b.add(new THREE.CircleGeometry(0.13, 24), 'posterSun', -1.277, 1.86, 0.96, { rot: [0, Math.PI / 2, 0], still: true });
  b.box(0.022, 0.26, 0.56, 'posterHill', -1.288, 1.46, 0.9, { r: 0.002 });
  b.box(0.023, 0.09, 0.56, 'posterBand', -1.287, 1.375, 0.9, { r: 0.002 });
  // postcards by the window, and a tally of days kept low where the bed hides most of it
  b.part = 'onBack';
  ([['card1', -1.02, 1.52, 0.1], ['card2', -0.82, 1.6, -0.12], ['card3', -0.98, 1.3, -0.08], ['card4', -0.78, 1.36, 0.14], ['card2', 0.84, 1.5, 0.06]] as [string, number, number, number][]).forEach(([s, x, y, r]) => {
    b.box(0.19, 0.13, 0.012, s, x, y, -1.693, { r: 0.002, rot: [0, 0, r] });
    b.box(0.05, 0.022, 0.014, 'tape', x - 0.07 * Math.cos(r), y + 0.062, -1.69, { r: 0.002, rot: [0, 0, r + 0.5] });
  });
  for (let i = 0; i < 9; i++) b.box(0.008, 0.07, 0.006, 'scratch', -1.2 + i * 0.03 + (i > 4 ? 0.03 : 0), 0.82, -1.697, { r: 0, rot: [0, 0, (i % 3 - 1) * 0.06] });
  mugInto(b, -0.25, WINDOW.y0, -1.62);                                 // a second mug, for company that has not come yet
  ([[0.34, -0.06], [0.36, -0.2], [0.33, -0.36], [0.37, -0.5], [0.34, -0.66]] as number[][]).forEach(([x, y], i) =>
    b.ball(0.06, 'leaf', x, WINDOW.y0 + y, -1.5, { scale: [0.9, 1.1, 0.35], rot: [0, 0, i % 2 ? 0.5 : -0.5], seg: 12 }));
  b.cyl(0.006, 0.006, 0.7, 'leafDark', 0.345, WINDOW.y0 - 0.33, -1.512, { seg: 6 });
  // desk, stool, the lamp, what is on the desk
  b.part = 'props';
  b.box(0.52, 0.05, 1.0, 'wood', 1.03, 0.74, -0.55, { r: 0.012 });
  for (const [x, z] of [[0.82, -1.0], [1.24, -1.0], [0.82, -0.1], [1.24, -0.1]]) b.box(0.05, 0.72, 0.05, 'woodDark', x, 0.36, z, { r: 0.008 });
  b.cyl(0.16, 0.16, 0.05, 'wood', 1.0, 0.47, -0.36);
  for (const a of [0, 2.1, 4.2]) b.cyl(0.02, 0.02, 0.46, 'woodDark', 1.0 + Math.cos(a) * 0.1, 0.23, -0.36 + Math.sin(a) * 0.1, { seg: 8 });
  b.cyl(0.075, 0.085, 0.03, 'lampBody', 1.14, 0.78, -0.9);
  b.limb([1.14, 0.79, -0.9], [1.1, 1.08, -0.84], 0.014, 'lampBody');
  b.limb([1.1, 1.08, -0.84], [0.98, 1.16, -0.72], 0.014, 'lampBody');
  b.cyl(0.05, 0.11, 0.13, 'lampShade', 0.95, 1.13, -0.69, { rot: [0.5, 0, 0.35] });
  b.box(0.3, 0.012, 0.4, 'paper', 0.98, 0.772, -0.3, { r: 0.003, rot: [0, 0.18, 0] });
  b.box(0.24, 0.004, 0.05, 'ink', 0.975, 0.78, -0.42, { r: 0.001, rot: [0, 0.18, 0] });
  b.cyl(0.1, 0.09, 0.015, 'plate', 0.95, 0.775, -0.62);
  b.cyl(0.062, 0.066, 0.045, 'pastry', 0.95, 0.805, -0.62);
  b.add(new THREE.TorusGeometry(0.034, 0.012, 6, 16), 'icing', 0.95, 0.83, -0.62, { rot: [Math.PI / 2, 0, 0] });
  b.box(0.15, 0.2, 0.1, 'paperBag', 1.17, 0.865, -0.6, { r: 0.012, rot: [0, 0.3, 0.04] });
  // the board over the desk: cards and string. A plan, or possibly a shopping list.
  b.part = 'onR';
  b.box(0.03, 0.62, 0.9, 'woodDark', 1.29, 1.72, -0.5, { r: 0.004 });
  b.box(0.035, 0.56, 0.84, 'cork', 1.285, 1.72, -0.5, { r: 0.004 });
  ([['card2', 1.86, -0.78], ['paper', 1.84, -0.48], ['card1', 1.6, -0.7], ['paper', 1.58, -0.36], ['card4', 1.8, -0.2]] as [string, number, number][]).forEach(([s, y, z], i) =>
    b.box(0.012, 0.13, 0.17, s, 1.262, y, z, { r: 0.002, rot: [(i % 2 ? 0.08 : -0.06), 0, 0] }));
  const str = (a: number[], c: number[]) => b.limb([1.255, a[0], a[1]], [1.255, c[0], c[1]], 0.005, 'string');
  str([1.86, -0.78], [1.84, -0.48]); str([1.84, -0.48], [1.6, -0.7]); str([1.84, -0.48], [1.8, -0.2]); str([1.6, -0.7], [1.58, -0.36]);
  b.box(0.02, 0.44, 0.34, 'mirror', 1.29, 1.5, -1.5, { r: 0.004 });
  b.part = 'props';
  b.box(0.36, 0.14, 0.42, 'steel', 1.12, 0.84, -1.5, { r: 0.03 });
  b.cyl(0.045, 0.045, 0.78, 'steel', 1.18, 0.39, -1.52, { seg: 10 });
  b.cyl(0.035, 0.03, 0.09, 'mug', 1.2, 0.955, -1.62);
  b.limb([1.2, 0.97, -1.62], [1.17, 1.1, -1.6], 0.008, 'string');
  b.box(1.15, 0.03, 1.55, 'rug', 0.3, 0.015, 0.6, { r: 0.012 });
  for (const z of [0.02, 0.32, 0.88, 1.18]) b.box(1.152, 0.032, 0.08, 'rugStripe', 0.3, 0.015, z, { r: 0.012 });
  b.box(0.34, 0.012, 0.24, 'paper', -0.62, 0.008, 1.52, { r: 0.003, rot: [0, 0.35, 0] });           // today's paper, slid under the door
  b.box(0.26, 0.004, 0.04, 'ink', -0.6, 0.016, 1.45, { r: 0.001, rot: [0, 0.35, 0] });

  const parts = b.build(root);
  for (const k of ['floor', 'corridor', 'opp', 'corrCeil', 'ceiling', 'sideCeil']) { const m = parts.get(k); if (m) m.castShadow = k !== 'floor' && k !== 'corridor'; }
  // The sun only gets in by the window, and its patch of light is on the floor by z = 4.05 at the lowest
  // (evening) sun. Nothing across the corridor or at its ends can stand in it, and the walls and ceilings
  // already keep it out of everywhere else, so those parts need not be drawn into the shadow map.
  for (const k of ['opp', 'walt', 'corrEnd']) { const m = parts.get(k); if (m) m.castShadow = false; }

  // ---- things that move or light up are their own objects
  const plant = new THREE.Group(); plant.position.set(0.18, WINDOW.y0, -1.62);
  { const pb = new Builder(); plantInto(pb, 'plant'); pb.build(plant); }
  root.add(plant);
  const radio = new THREE.Group(); radio.position.set(-1.17, 1.54, -0.38);
  { const rb = new Builder(); rb.box(0.14, 0.15, 0.24, 'radio', 0, 0.075, 0, { r: 0.02 }); rb.cyl(0.045, 0.045, 0.01, 'radioDial', 0.075, 0.09, -0.04, { rot: [0, 0, Math.PI / 2], seg: 14 }); rb.cyl(0.005, 0.005, 0.3, 'steel', -0.03, 0.28, 0.1, { rot: [0.3, 0, 0], seg: 6 }); rb.build(radio); }
  root.add(radio);

  const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.9), new THREE.MeshBasicMaterial({ map: skyMap, toneMapped: false }));
  sky.position.set(0, 2.5, -3.4); root.add(sky);
  const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), glow('#fff0c2')); lampGlow.position.set(0.94, 1.09, -0.675); root.add(lampGlow);
  const corridorGlow = glow('#e6fff4'), waltGlow = glow('#fff0c2'), endGlow = glow('#ffd9a0');
  const tubes = new THREE.Group(); root.add(tubes);
  for (const x of [-3.4, 0.4, 4.2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.18), corridorGlow); m.position.set(x, CELL.h - 0.085, 3.1); tubes.add(m); }
  { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), waltGlow); m.position.set(-1.05, 2.3, 6.3); root.add(m); }
  for (const ex of [CORRIDOR.x0 - 0.1, CORRIDOR.x1 + 0.1]) { const sx = ex > 0 ? -1 : 1; const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.3), endGlow); m.position.set(ex + sx * 0.13, 1.6, 3.1); root.add(m); }

  return { root, parts, door: parts.get('door')!, sky, lampGlow, corridorGlow, waltGlow, endGlow, plant, radio, tubes };
}
