// The key scene for the style exploration: Norman's cell on C Block, early evening.
// One set of geometry, tagged by material slot and by architectural part, so every look paints
// the same place with its own materials, light and camera.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const DADO = 1.15;

export function buildScene(opts = {}) {
  const root = new THREE.Group();
  const meshes = [];
  let curPart = 'props';

  const add = (geo, slot, x, y, z, o = {}) => {
    const m = new THREE.Mesh(geo);
    m.position.set(x, y, z);
    m.userData.slot = slot;
    m.userData.part = o.part || curPart;
    m.castShadow = o.cast !== false;
    m.receiveShadow = o.recv !== false;
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    (o.parent || root).add(m);
    meshes.push(m);
    return m;
  };
  const rbox = (w, h, d, r) => r <= 0 ? new THREE.BoxGeometry(w, h, d)
    : new RoundedBoxGeometry(w, h, d, 3, Math.min(r, 0.49 * Math.min(w, h, d)));
  const B = (w, h, d, slot, x, y, z, o = {}) => add(rbox(w, h, d, o.r === undefined ? 0.02 : o.r), slot, x, y, z, o);
  const Cy = (rt, rb, h, slot, x, y, z, o = {}) => add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 20), slot, x, y, z, o);
  const Sp = (r, slot, x, y, z, o = {}) => add(new THREE.SphereGeometry(r, 28, 18), slot, x, y, z, o);
  const limb = (a, b, r, slot, o = {}) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const d = vb.clone().sub(va), len = d.length();
    const m = add(new THREE.CapsuleGeometry(r, len, 6, 14), slot, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, o);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };

  // A wall rectangle, painted institution-style: green below the dado line, cream above.
  function wall(part, axis, c, u0, u1, v0, v1, t = 0.2, slots = ['wallLo', 'wallTrim', 'wallHi']) {
    const seg = (a, b, slot, extra = 0) => {
      if (b - a < 1e-4) return;
      const w = u1 - u0, h = b - a;
      const g = new THREE.BoxGeometry(axis === 'x' ? t + extra : w, h, axis === 'x' ? w : t + extra);
      add(g, slot, axis === 'x' ? c : (u0 + u1) / 2, (a + b) / 2, axis === 'x' ? (u0 + u1) / 2 : c, { part });
    };
    seg(v0, Math.min(v1, DADO), slots[0]);
    seg(Math.max(v0, DADO), Math.min(v1, DADO + 0.07), slots[1], 0.014);
    seg(Math.max(v0, DADO + 0.07), v1, slots[2]);
  }
  const stub = (part, axis, c, u0, u1, t = 0.2) => {
    const w = u1 - u0, h = 0.26;
    add(new THREE.BoxGeometry(axis === 'x' ? t : w, h, axis === 'x' ? w : t), 'wallLo', axis === 'x' ? c : (u0 + u1) / 2, h / 2, axis === 'x' ? (u0 + u1) / 2 : c, { part: 'stub:' + part });
    add(new THREE.BoxGeometry(axis === 'x' ? t + 0.004 : w + 0.004, 0.02, axis === 'x' ? w + 0.004 : t + 0.004), 'wallCut', axis === 'x' ? c : (u0 + u1) / 2, h + 0.01, axis === 'x' ? (u0 + u1) / 2 : c, { part: 'stub:' + part });
  };

  function bars(part, zc, x0, x1, y1, o = {}) {
    const n = Math.round((x1 - x0) / 0.16);
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n;
      Cy(0.019, 0.019, y1, 'bars', x, y1 / 2, zc, { part, seg: 10 });
    }
    for (const y of [0.1, 1.18, 2.25, y1 - 0.06]) B(x1 - x0 + 0.06, 0.07, 0.06, 'bars', (x0 + x1) / 2, y, zc, { part, r: 0.012 });
    if (o.door) {
      // the door frame and its lock plate
      const [d0, d1] = o.door;
      for (const x of [d0, d1]) B(0.07, 2.3, 0.075, 'bars', x, 1.15, zc + 0.012, { part, r: 0.012 });
      B(d1 - d0 + 0.07, 0.08, 0.075, 'bars', (d0 + d1) / 2, 2.3, zc + 0.012, { part, r: 0.012 });
      B(0.16, 0.24, 0.085, 'barsPlate', d0 + 0.02, 1.12, zc + 0.02, { part, r: 0.02 });
      B(1.0, 0.035, 0.02, 'barsPlate', 0.0, 1.9, zc + 0.045, { part, r: 0.005 }); // number plate: C-14
    }
  }

  // ---------------------------------------------------------------- shell: Norman's cell
  curPart = 'floor';
  add(new THREE.BoxGeometry(2.8, 0.2, 3.7), 'floor', 0, -0.1, 0.05);
  wall('wallL', 'x', -1.4, -1.9, 1.9, 0, 2.9);
  wall('wallR', 'x', 1.4, -1.9, 1.9, 0, 2.9);
  // back wall with the high window
  const WX0 = -0.5, WX1 = 0.5, WY0 = 1.72, WY1 = 2.42;
  wall('wallBack', 'z', -1.8, -1.3, WX0, 0, 2.9);
  wall('wallBack', 'z', -1.8, WX1, 1.3, 0, 2.9);
  wall('wallBack', 'z', -1.8, WX0, WX1, 0, WY0);
  wall('wallBack', 'z', -1.8, WX0, WX1, WY1, 2.9);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) Cy(0.02, 0.02, WY1 - WY0, 'bars', x, (WY0 + WY1) / 2, -1.82, { part: 'wallBack', seg: 10 });
  B(1.12, 0.06, 0.34, 'sill', 0, WY0 - 0.03, -1.66, { part: 'wallBack', r: 0.015 });
  add(new THREE.PlaneGeometry(4.2, 3.4), 'sky', 0, 2.3, -2.9, { part: 'sky', cast: false, recv: false });
  add(new THREE.BoxGeometry(2.8, 0.2, 3.8), 'ceiling', 0, 3.0, 0, { part: 'ceiling' });
  bars('front', 1.8, -1.3, 1.3, 2.9, { door: [-0.45, 0.55] });
  stub('wallR', 'x', 1.4, -1.9, 1.9); stub('wallL', 'x', -1.4, -1.9, 1.9); stub('wallBack', 'z', -1.8, -1.3, 1.3);
  B(2.6, 0.05, 0.1, 'bars', 0, 0.025, 1.8, { part: 'stub:front', r: 0.01 });

  // ---------------------------------------------------------------- corridor
  curPart = 'corridor';
  add(new THREE.BoxGeometry(14, 0.2, 2.4), 'corrFloor', 0, -0.1, 3.1);
  add(new THREE.BoxGeometry(14, 0.012, 0.09), 'line', 0, 0.004, 2.2, { cast: false });
  add(new THREE.BoxGeometry(14, 0.012, 0.09), 'line', 0, 0.004, 4.0, { cast: false });
  add(new THREE.BoxGeometry(14, 0.2, 2.4), 'ceiling', 0, 3.0, 3.1, { part: 'corrCeil' });
  for (const x of [-3.4, 0.4, 4.2]) {
    B(1.3, 0.07, 0.26, 'fixture', x, 2.86, 3.1, { part: 'corrCeil', r: 0.02, cast: false });
    B(1.2, 0.04, 0.18, 'glowCool', x, 2.82, 3.1, { part: 'corrCeil', r: 0.015, cast: false, recv: false });
  }
  // same-side neighbours: just their fronts, and the piers between cells
  for (const cx of [-2.8, 2.8]) bars('sideFront', 1.8, cx - 1.3, cx + 1.3, 2.9);
  for (const px of [-4.2, 4.2]) wall('sidePiers', 'x', px, 1.7, 1.9, 0, 2.9);
  wall('sideBack', 'z', 1.55, -7, -1.5, 0, 2.9, 0.1, ['dark', 'dark', 'dark']);
  wall('sideBack', 'z', 1.55, 1.5, 7, 0, 2.9, 0.1, ['dark', 'dark', 'dark']);

  // ---------------------------------------------------------------- across the corridor
  curPart = 'opp';
  for (const cx of [-2.8, 0, 2.8]) bars('oppFront', 4.4, cx - 1.3, cx + 1.3, 2.9, cx === 0 ? { door: [-0.55, 0.45] } : {});
  for (const px of [-4.2, -1.4, 1.4, 4.2]) wall('oppWalls', 'x', px, 4.3, 8.0, 0, 2.9);
  wall('oppBack', 'z', 8.0, -4.2, 4.2, 0, 2.9);
  add(new THREE.BoxGeometry(8.6, 0.2, 3.8), 'floor', 0, -0.1, 6.2, { part: 'oppFloor' });
  add(new THREE.BoxGeometry(8.6, 0.2, 3.8), 'ceiling', 0, 3.0, 6.2, { part: 'oppCeil' });
  for (const px of [-4.2, -1.4, 1.4, 4.2]) stub('oppWalls', 'x', px, 4.3, 8.0);
  stub('oppBack', 'z', 8.0, -4.2, 4.2);
  // Walt's cell: a bed, a lot of books, a chessboard he plays against himself
  curPart = 'walt';
  B(0.85, 0.08, 1.9, 'steel', 0.85, 0.4, 6.6, { r: 0.02 });
  B(0.8, 0.16, 1.85, 'mattress', 0.85, 0.52, 6.6, { r: 0.05 });
  B(0.82, 0.18, 1.0, 'blanket2', 0.85, 0.54, 7.0, { r: 0.06 });
  B(0.24, 0.04, 1.6, 'wood', 1.2, 1.5, 6.4);
  B(0.24, 0.04, 1.6, 'wood', 1.2, 1.9, 6.4);
  const bookCols = ['book1', 'book2', 'book3', 'book4', 'book2', 'book1', 'book3', 'book4', 'book1', 'book3'];
  bookCols.forEach((s, i) => { B(0.16, 0.2 + (i % 3) * 0.03, 0.055, s, 1.2, 1.62 + (i % 3) * 0.015, 5.72 + i * 0.075, { r: 0.006 }); B(0.16, 0.22 - (i % 2) * 0.03, 0.055, bookCols[(i + 3) % 10], 1.2, 2.03 - (i % 2) * 0.015, 5.72 + i * 0.075, { r: 0.006 }); });
  Cy(0.2, 0.2, 0.5, 'wood', -0.55, 0.25, 5.6);               // stool-table
  B(0.36, 0.03, 0.36, 'chess', -0.55, 0.515, 5.6, { r: 0.005 });
  for (const [x, z] of [[-0.62, 5.55], [-0.5, 5.66], [-0.47, 5.5]]) Cy(0.022, 0.03, 0.09, 'paper', x, 0.575, z, { seg: 8 });
  Sp(0.07, 'glowWarm', -1.05, 2.3, 6.3, { cast: false, recv: false });
  Cy(0.16, 0.24, 0.2, 'paperShade', -1.05, 2.36, 6.3, { cast: false });

  // ---------------------------------------------------------------- Norman's things
  curPart = 'props';
  // bed along the left wall
  B(0.88, 0.07, 1.92, 'steel', -0.84, 0.4, -0.72, { r: 0.02 });
  for (const [x, z] of [[-1.24, -1.64], [-0.44, -1.64], [-1.24, 0.2], [-0.44, 0.2]]) Cy(0.03, 0.03, 0.4, 'steel', x, 0.2, z, { seg: 10 });
  B(0.84, 0.17, 1.88, 'mattress', -0.84, 0.52, -0.72, { r: 0.06 });
  B(0.86, 0.19, 1.12, 'blanket', -0.84, 0.535, -0.33, { r: 0.07 });
  B(0.865, 0.195, 0.1, 'blanketStripe', -0.84, 0.535, -0.72, { r: 0.04 });
  B(0.865, 0.195, 0.05, 'blanketStripe', -0.84, 0.535, -0.6, { r: 0.02 });
  B(0.6, 0.15, 0.4, 'pillow', -0.86, 0.68, -1.4, { r: 0.07, rot: [0.08, 0, 0] });
  // slippers, side by side, because he is that sort of man
  B(0.11, 0.07, 0.26, 'slipper', -0.26, 0.035, -0.02, { r: 0.035, rot: [0, 0.12, 0] });
  B(0.11, 0.07, 0.26, 'slipper', -0.12, 0.035, 0.0, { r: 0.035, rot: [0, 0.05, 0] });
  curPart = 'onL';
  // shelf over the bed: the Book of Freedom, a snow globe, a radio
  B(0.24, 0.04, 1.15, 'wood', -1.18, 1.52, -0.75, { r: 0.008 });
  for (const z of [-1.2, -0.3]) B(0.2, 0.16, 0.03, 'woodDark', -1.2, 1.43, z, { r: 0.004 });
  [['book1', 0.25], ['book2', 0.21], ['book3', 0.23], ['book4', 0.19]].forEach(([s, h], i) => B(0.16, h, 0.05, s, -1.18, 1.54 + h / 2, -1.22 + i * 0.062, { r: 0.006 }));
  B(0.17, 0.26, 0.07, 'bookFreedom', -1.17, 1.67, -0.93, { r: 0.008, rot: [0.22, 0, 0] });
  Cy(0.075, 0.085, 0.04, 'woodDark', -1.17, 1.56, -0.68);
  Sp(0.075, 'glass', -1.17, 1.645, -0.68);
  B(0.14, 0.15, 0.24, 'radio', -1.17, 1.615, -0.38, { r: 0.02 });
  Cy(0.045, 0.045, 0.01, 'radioDial', -1.095, 1.63, -0.42, { rot: [0, 0, Math.PI / 2], seg: 16, cast: false });
  Cy(0.005, 0.005, 0.3, 'steel', -1.2, 1.82, -0.28, { rot: [0.3, 0, 0], seg: 6 });
  // travel poster on the left wall, toward the door
  B(0.02, 0.78, 0.56, 'posterSky', -1.29, 1.72, 0.9, { r: 0.002, cast: false });
  add(new THREE.CircleGeometry(0.13, 28), 'posterSun', -1.277, 1.86, 0.96, { rot: [0, Math.PI / 2, 0], cast: false, recv: false });
  B(0.022, 0.26, 0.56, 'posterHill', -1.288, 1.46, 0.9, { r: 0.002, cast: false });
  B(0.023, 0.09, 0.56, 'posterBand', -1.287, 1.375, 0.9, { r: 0.002, cast: false });
  curPart = 'props';
  curPart = 'onBack';
  // postcards by the window: where he has been
  [['card1', -1.02, 1.52, 0.1], ['card2', -0.82, 1.6, -0.12], ['card3', -0.98, 1.3, -0.08], ['card4', -0.78, 1.36, 0.14]].forEach(([s, x, y, r]) =>
    B(0.19, 0.13, 0.012, s, x, y, -1.693, { r: 0.002, rot: [0, 0, r], cast: false }));
  // the plant on the sill, and the bit of it that has got away
  Cy(0.1, 0.075, 0.15, 'pot', 0.18, WY0 + 0.075, -1.62);
  Cy(0.108, 0.108, 0.03, 'pot', 0.18, WY0 + 0.15, -1.62);
  const leaf = (x, y, z, s, rx, rz) => Sp(0.075, 'leaf', x, y, z, { scale: [s * 1.0, s * 0.42, s * 1.45], rot: [rx, rz * 2.2, rz] });
  [[0.18, 0.3, -1.6, 1.2, -0.9, 0.2], [0.07, 0.24, -1.58, 1.05, -0.5, 0.9], [0.3, 0.26, -1.6, 1.1, -0.6, -0.8], [0.2, 0.22, -1.5, 0.95, 0.5, 0.1],
   [0.11, 0.36, -1.66, 0.9, -1.2, 0.5], [0.27, 0.38, -1.64, 0.85, -1.1, -0.4]].forEach(([x, y, z, s, rx, rz]) => leaf(x, WY0 + y, z, s, rx, rz));
  [[0.34, -0.06, -1.5], [0.36, -0.2, -1.5], [0.33, -0.36, -1.51], [0.37, -0.5, -1.5], [0.34, -0.66, -1.5]].forEach(([x, y, z], i) =>
    Sp(0.06, 'leaf', x, WY0 + y, z, { scale: [0.9, 1.1, 0.35], rot: [0, 0, i % 2 ? 0.5 : -0.5] }));
  Cy(0.007, 0.007, 0.7, 'leafDark', 0.345, WY0 - 0.33, -1.512, { seg: 6 });
  Cy(0.06, 0.05, 0.1, 'mug', -0.25, WY0 + 0.05, -1.62);      // a second mug, for company that has not come yet
  curPart = 'props';
  // desk and stool on the right wall
  B(0.52, 0.05, 1.0, 'wood', 1.03, 0.74, -0.55, { r: 0.012 });
  for (const [x, z] of [[0.82, -1.0], [1.24, -1.0], [0.82, -0.1], [1.24, -0.1]]) B(0.05, 0.72, 0.05, 'woodDark', x, 0.36, z, { r: 0.008 });
  Cy(0.17, 0.17, 0.05, 'wood', 0.5, 0.47, -0.42);
  for (const a of [0, 2.1, 4.2]) Cy(0.02, 0.02, 0.46, 'woodDark', 0.5 + Math.cos(a) * 0.11, 0.23, -0.42 + Math.sin(a) * 0.11, { seg: 8 });
  // desk lamp
  Cy(0.075, 0.085, 0.03, 'lampBody', 1.14, 0.78, -0.9);
  limb([1.14, 0.79, -0.9], [1.1, 1.08, -0.84], 0.014, 'lampBody');
  limb([1.1, 1.08, -0.84], [0.98, 1.16, -0.72], 0.014, 'lampBody');
  Cy(0.05, 0.11, 0.13, 'lampShade', 0.95, 1.13, -0.69, { rot: [0.5, 0, 0.35] });
  Sp(0.04, 'glowWarm', 0.94, 1.09, -0.675, { cast: false, recv: false });
  // on the desk: yesterday's paper, a bakery bag, the cinnamon roll he is saving
  B(0.3, 0.012, 0.4, 'paper', 0.98, 0.772, -0.3, { r: 0.003, rot: [0, 0.18, 0] });
  B(0.24, 0.004, 0.05, 'ink', 0.975, 0.78, -0.42, { r: 0.001, rot: [0, 0.18, 0], cast: false });
  Cy(0.1, 0.09, 0.015, 'plate', 0.95, 0.775, -0.62);
  Cy(0.062, 0.066, 0.045, 'pastry', 0.95, 0.805, -0.62);
  add(new THREE.TorusGeometry(0.034, 0.012, 8, 20), 'icing', 0.95, 0.83, -0.62, { rot: [Math.PI / 2, 0, 0], cast: false });
  B(0.15, 0.2, 0.1, 'paperBag', 1.17, 0.865, -0.6, { r: 0.012, rot: [0, 0.3, 0.04] });
  curPart = 'onR';
  // the board over the desk: cards and string. A plan, or possibly a shopping list.
  B(0.03, 0.62, 0.9, 'woodDark', 1.29, 1.72, -0.5, { r: 0.004, cast: false });
  B(0.035, 0.56, 0.84, 'cork', 1.285, 1.72, -0.5, { r: 0.004, cast: false });
  [['card2', 1.86, -0.78], ['paper', 1.84, -0.48], ['card1', 1.6, -0.7], ['paper', 1.58, -0.36], ['card4', 1.8, -0.2]].forEach(([s, y, z], i) =>
    B(0.012, 0.13, 0.17, s, 1.262, y, z, { r: 0.002, rot: [(i % 2 ? 0.08 : -0.06), 0, 0], cast: false }));
  const str = (a, b) => limb([1.255, a[0], a[1]], [1.255, b[0], b[1]], 0.005, 'string', { cast: false });
  str([1.86, -0.78], [1.84, -0.48]); str([1.84, -0.48], [1.6, -0.7]); str([1.84, -0.48], [1.8, -0.2]); str([1.6, -0.7], [1.58, -0.36]);
  curPart = 'props';
  // steel sink and mirror in the back corner
  B(0.36, 0.14, 0.42, 'steel', 1.12, 0.84, -1.5, { r: 0.03 });
  Cy(0.045, 0.045, 0.78, 'steel', 1.18, 0.39, -1.52, { seg: 12 });
  B(0.02, 0.44, 0.34, 'mirror', 1.29, 1.5, -1.5, { r: 0.004, cast: false, part: 'onR' });
  Cy(0.035, 0.03, 0.09, 'mug', 1.2, 0.955, -1.62);
  limb([1.2, 0.97, -1.62], [1.17, 1.1, -1.6], 0.008, 'string', { cast: false });
  // rug
  B(1.15, 0.03, 1.55, 'rug', 0.3, 0.015, 0.6, { r: 0.012, cast: false });
  for (const z of [0.02, 0.32, 0.88, 1.18]) B(1.152, 0.032, 0.08, 'rugStripe', 0.3, 0.015, z, { r: 0.012, cast: false });
  // today's paper, slid under the door
  B(0.34, 0.012, 0.24, 'paper', -0.62, 0.008, 1.52, { r: 0.003, rot: [0, 0.35, 0] });
  B(0.26, 0.004, 0.04, 'ink', -0.6, 0.016, 1.45, { r: 0.001, rot: [0, 0.35, 0], cast: false });

  // ---------------------------------------------------------------- people
  function character(o) {
    const g = new THREE.Group();
    const part = o.part || 'char';
    const P = (geo, slot, x, y, z, oo = {}) => add(geo, slot, x, y, z, { ...oo, parent: g, part });
    const L = (a, b, r, slot) => limb(a, b, r, slot, { parent: g, part });
    const k = o.k, belly = o.belly || 1;
    if (o.pose === 'sit') {
      for (const s of [-1, 1]) { L([s * 0.13, 0.46, 0.02], [s * 0.13, 0.46, 0.4], 0.105, k.pants); L([s * 0.13, 0.44, 0.42], [s * 0.13, 0.14, 0.44], 0.095, k.pants);
        P(rbox(0.17, 0.1, 0.27, 0.04), k.shoes, s * 0.13, 0.06, 0.5); }
    } else {
      for (const s of [-1, 1]) { L([s * 0.13, 0.5, 0], [s * 0.13, 0.15, 0], 0.105, k.pants); P(rbox(0.18, 0.11, 0.29, 0.045), k.shoes, s * 0.13, 0.055, 0.05); }
    }
    P(new THREE.CapsuleGeometry(0.255, 0.26, 8, 20), k.top, 0, 0.74, 0, { scale: [1.06 * belly, 1, 0.88 * belly] });
    if (k.shirt) P(new THREE.TorusGeometry(0.175, 0.034, 10, 28), k.shirt, 0, 0.992, 0.012, { rot: [Math.PI / 2, 0, 0], scale: [1.05, 0.95, 1], cast: false });
    if (k.buttons) for (const [y, z] of [[0.6, 0.222], [0.73, 0.226]]) P(new THREE.SphereGeometry(0.02, 10, 8), k.buttons, 0, y, z * belly, { cast: false });
    // head
    P(new THREE.SphereGeometry(0.31, 32, 22), k.skin, 0, 1.23, 0, { scale: [1.05, 0.95, 0.98] });
    for (const s of [-1, 1]) {
      P(new THREE.SphereGeometry(0.06, 14, 10), k.skin, s * 0.32, 1.2, 0, { scale: [0.6, 1, 0.9] });
      P(new THREE.SphereGeometry(0.034, 12, 10), 'ink', s * 0.115, 1.26, 0.277, { cast: false });
    }
    P(new THREE.SphereGeometry(0.052, 14, 10), k.nose || k.skin, 0, 1.2, 0.3, { cast: false });
    P(new THREE.TorusGeometry(0.055, 0.009, 6, 14, Math.PI * 0.8), 'ink', 0, 1.135, 0.283, { rot: [0.12, 0, Math.PI + Math.PI * 0.1], cast: false });
    if (o.hair === 'part') {
      P(new THREE.SphereGeometry(0.33, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), k.hair, 0, 1.265, -0.035, { scale: [1.08, 1.0, 1.05], rot: [-0.42, 0, 0] });
      P(new THREE.SphereGeometry(0.17, 20, 14), k.hair, -0.05, 1.468, 0.165, { scale: [1.55, 0.46, 0.9], rot: [0.25, 0, 0.2] });
      P(new THREE.SphereGeometry(0.1, 16, 12), k.hair, 0.2, 1.44, 0.17, { scale: [1.1, 0.6, 0.9], rot: [0.2, 0, -0.5] });
    } else if (o.hair === 'bald') {
      P(new THREE.SphereGeometry(0.325, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), k.hair, 0, 1.22, -0.02, { scale: [1.07, 0.9, 1.03], rot: [-1.25, 0, 0] });
      P(new THREE.SphereGeometry(0.2, 18, 14), k.hair, 0, 1.07, 0.17, { scale: [1.15, 0.8, 0.75] });
    } else if (o.hair === 'cap') {
      P(new THREE.SphereGeometry(0.325, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), k.hair, 0, 1.23, -0.02, { scale: [1.06, 0.9, 1.02], rot: [-0.9, 0, 0] });
      P(new THREE.CylinderGeometry(0.3, 0.32, 0.13, 24), k.cap, 0, 1.5, 0);
      P(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20), k.cap, 0, 1.445, 0.26, { scale: [1.2, 1, 0.8] });
      P(rbox(0.17, 0.045, 0.05, 0.02), k.hair, 0, 1.15, 0.3, { cast: false });
    }
    if (o.glasses) {
      for (const s of [-1, 1]) P(new THREE.TorusGeometry(0.072, 0.009, 6, 22), 'ink', s * 0.115, 1.26, 0.292, { cast: false });
      P(rbox(0.07, 0.012, 0.012, 0.004), 'ink', 0, 1.265, 0.3, { cast: false });
    }
    // arms
    const hand = (p) => P(new THREE.SphereGeometry(0.1, 18, 14), k.skin, p[0], p[1], p[2]);
    const arm = (s, h) => { L([s * 0.3, 0.92, 0], h, 0.085, k.top); hand(h); };
    if (o.pose === 'wave') {
      arm(-1, [-0.36, 0.55, 0.06]); arm(1, [0.52, 1.28, 0.12]);
    } else if (o.pose === 'paper') {
      arm(-1, [-0.22, 0.86, 0.3]); arm(1, [0.22, 0.86, 0.3]);
      P(rbox(0.56, 0.36, 0.02, 0.004), 'paper', 0, 0.98, 0.36, { rot: [-0.45, 0, 0] });
    } else if (o.pose === 'sit') {
      arm(-1, [-0.13, 0.74, 0.3]); arm(1, [0.13, 0.74, 0.3]);
      P(rbox(0.3, 0.2, 0.035, 0.006), 'book3', 0, 0.8, 0.34, { rot: [-0.6, 0, 0] });
    } else { // holding a mug in both hands
      arm(-1, [-0.085, 0.8, 0.3]); arm(1, [0.085, 0.8, 0.3]);
      P(new THREE.CylinderGeometry(0.068, 0.06, 0.12, 18), 'mug', 0, 0.86, 0.33);
      P(new THREE.CylinderGeometry(0.058, 0.058, 0.005, 18), 'tea', 0, 0.918, 0.33, { cast: false });
    }
    root.add(g);
    return g;
  }

  const norman = character({ pose: opts.normanPose || 'mug', hair: 'part', glasses: true, part: 'norman',
    k: { skin: 'nSkin', nose: 'nNose', hair: 'nHair', top: 'cardigan', shirt: 'uniform', buttons: 'woodDark', pants: 'uniform2', shoes: 'slipper' } });
  norman.position.set(0.2, 0.03, 0.5);
  const walt = character({ pose: 'sit', hair: 'bald', part: 'walt',
    k: { skin: 'wSkin', hair: 'wHair', top: 'uniform', pants: 'uniform2', shoes: 'shoe' } });
  walt.position.set(0.72, 0.14, 6.25); walt.rotation.y = Math.PI * 1.22;
  const doyle = character({ pose: 'paper', hair: 'cap', belly: 1.12, part: 'doyle',
    k: { skin: 'dSkin', hair: 'dHair', cap: 'guard', top: 'guard', shirt: 'guardShirt', pants: 'guard2', shoes: 'shoe' } });
  doyle.position.set(-2.15, 0, 3.15); doyle.rotation.y = Math.PI * 0.42;

  return { root, meshes, norman, walt, doyle };
}

// The brief's palette for the visible prison: faded institutional greens, cream, concrete, muted blues,
// warm light, small pockets of green, and a few personal things with real colour in them.
export const BASE_PALETTE = {
  wallLo: '#8ea68f', wallTrim: '#6f8a76', wallHi: '#e7dcc2', wallCut: '#4b5a52', ceiling: '#d9d2bf', floor: '#b3ada1', corrFloor: '#98958c', line: '#d9b54a',
  dark: '#3c4743', bars: '#4f5e59', barsPlate: '#3f4c48', sill: '#c9c2b2', sky: '#ffc98a', fixture: '#cfd3cb', glowCool: '#e6fff4', glowWarm: '#fff0c2',
  steel: '#8f9b9b', mattress: '#e3dccb', blanket: '#6d8cab', blanketStripe: '#e9e1cf', blanket2: '#a45c4a', pillow: '#f2ecde',
  wood: '#b07c4f', woodDark: '#7a5236', cork: '#c2935e', string: '#c8402f', paper: '#efe8d6', ink: '#2c2a2c', plate: '#f1ece0', pastry: '#b9783f', icing: '#f6efe1', paperBag: '#c9a36b',
  book1: '#b5523b', book2: '#d2a23f', book3: '#3f7f7a', book4: '#5c6f9c', bookFreedom: '#c8402f', glass: '#cfe6ea', radio: '#c96f4a', radioDial: '#efe8d6',
  posterSky: '#f2c96d', posterSun: '#e4573d', posterHill: '#4f8a78', posterBand: '#2f5d5c',
  card1: '#7fb7c9', card2: '#f0a35e', card3: '#9bc48b', card4: '#e98b8b', chess: '#d8cfba',
  pot: '#c4683f', leaf: '#5f9d57', leafDark: '#3f7343', mug: '#f0ead9', tea: '#9a5b34',
  lampBody: '#3f6f77', lampShade: '#e6b84f', paperShade: '#f0dcae', mirror: '#bcd3d6',
  rug: '#c4573d', rugStripe: '#edd9b2', slipper: '#9a3f3a', shoe: '#3a3533',
  nSkin: '#f2c8a6', nNose: '#eab592', nHair: '#6a4a35', cardigan: '#d3a443', uniform: '#93a9bd', uniform2: '#6f8aa3',
  wSkin: '#c99672', wHair: '#f1eee6', dSkin: '#e6b998', dHair: '#5b4636', guard: '#34455e', guard2: '#2b3950', guardShirt: '#c9d3dc',
};
