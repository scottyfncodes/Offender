// The sets for offender's look work: Norman's cell on C Block, the intake wall, and a few small
// still lifes for icons and journal drawings. Geometry is tagged by material slot and by
// architectural part, so one set can be lit, cut away and painted many ways.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const DADO = 1.15;

// ------------------------------------------------------------------ a small kit of makers
export function makeKit() {
  const root = new THREE.Group();
  const meshes = [];
  const K = { root, meshes, part: 'props' };

  const add = (geo, slot, x, y, z, o = {}) => {
    const m = new THREE.Mesh(geo);
    m.position.set(x, y, z);
    m.userData.slot = slot;
    m.userData.part = o.part || K.part;
    if (o.map) m.userData.map = o.map;
    if (o.still) m.userData.still = true;         // machined things keep their edges
    m.castShadow = o.cast !== false;
    m.receiveShadow = o.recv !== false;
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    (o.parent || root).add(m);
    meshes.push(m);
    return m;
  };
  const rbox = (w, h, d, r) => r <= 0 ? new THREE.BoxGeometry(w, h, d)
    : new RoundedBoxGeometry(w, h, d, 4, Math.min(r, 0.49 * Math.min(w, h, d)));
  const B = (w, h, d, slot, x, y, z, o = {}) => add(rbox(w, h, d, o.r === undefined ? 0.02 : o.r), slot, x, y, z, o);
  const Cy = (rt, rb, h, slot, x, y, z, o = {}) => add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 22, o.hseg || 1), slot, x, y, z, o);
  const Sp = (r, slot, x, y, z, o = {}) => add(new THREE.SphereGeometry(r, 30, 20), slot, x, y, z, o);
  const limb = (a, b, r, slot, o = {}) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const d = vb.clone().sub(va), len = d.length();
    const m = add(new THREE.CapsuleGeometry(r, len, 6, 16), slot, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, o);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };

  // A wall rectangle, painted institution-style: green below the dado line, cream above.
  function wall(part, axis, c, u0, u1, v0, v1, t = 0.2, slots = ['wallLo', 'wallTrim', 'wallHi']) {
    const seg = (a, b, slot, extra = 0) => {
      if (b - a < 1e-4) return;
      const w = u1 - u0, h = b - a;
      const g = new THREE.BoxGeometry(axis === 'x' ? t + extra : w, h, axis === 'x' ? w : t + extra);
      add(g, slot, axis === 'x' ? c : (u0 + u1) / 2, (a + b) / 2, axis === 'x' ? (u0 + u1) / 2 : c, { part, still: true });
    };
    seg(v0, Math.min(v1, DADO), slots[0]);
    seg(Math.max(v0, DADO), Math.min(v1, DADO + 0.07), slots[1], 0.014);
    seg(Math.max(v0, DADO + 0.07), v1, slots[2]);
  }
  const stub = (part, axis, c, u0, u1, t = 0.2) => {
    const w = u1 - u0, h = 0.26, p = { part: 'stub:' + part, still: true };
    add(new THREE.BoxGeometry(axis === 'x' ? t : w, h, axis === 'x' ? w : t), 'wallLo', axis === 'x' ? c : (u0 + u1) / 2, h / 2, axis === 'x' ? (u0 + u1) / 2 : c, p);
    add(new THREE.BoxGeometry(axis === 'x' ? t + 0.004 : w + 0.004, 0.02, axis === 'x' ? w + 0.004 : t + 0.004), 'wallCut', axis === 'x' ? c : (u0 + u1) / 2, h + 0.01, axis === 'x' ? (u0 + u1) / 2 : c, p);
  };
  function bars(part, zc, x0, x1, y1, o = {}) {
    const n = Math.round((x1 - x0) / 0.16);
    for (let i = 0; i <= n; i++) Cy(0.019, 0.019, y1, 'bars', x0 + (x1 - x0) * i / n, y1 / 2, zc, { part, seg: 10 });
    for (const y of [0.1, 1.18, 2.25, y1 - 0.06]) B(x1 - x0 + 0.06, 0.07, 0.06, 'bars', (x0 + x1) / 2, y, zc, { part, r: 0.012 });
    if (o.door) {
      const [d0, d1] = o.door;
      for (const x of [d0, d1]) B(0.07, 2.3, 0.075, 'bars', x, 1.15, zc + 0.012, { part, r: 0.012 });
      B(d1 - d0 + 0.07, 0.08, 0.075, 'bars', (d0 + d1) / 2, 2.3, zc + 0.012, { part, r: 0.012 });
      B(0.16, 0.24, 0.085, 'barsPlate', d0 + 0.02, 1.12, zc + 0.02, { part, r: 0.02 });
    }
  }

  // A potted plant: the one living thing he is responsible for.
  function plant(x, y, z, o = {}) {
    const s = o.s || 1, part = o.part;
    Cy(0.1 * s, 0.075 * s, 0.15 * s, 'pot', x, y + 0.075 * s, z, { part });
    Cy(0.108 * s, 0.108 * s, 0.03 * s, 'pot', x, y + 0.15 * s, z, { part });
    Cy(0.092 * s, 0.092 * s, 0.01 * s, 'soil', x, y + 0.166 * s, z, { part, cast: false });
    [[0, 0.3, 0.02, 1.2, -0.9, 0.2], [-0.11, 0.24, 0.04, 1.05, -0.5, 0.9], [0.12, 0.26, 0.02, 1.1, -0.6, -0.8], [0.02, 0.22, 0.12, 0.95, 0.5, 0.1],
     [-0.07, 0.36, -0.04, 0.9, -1.2, 0.5], [0.09, 0.38, -0.02, 0.85, -1.1, -0.4], [0.0, 0.44, 0.0, 0.7, -1.4, 0.1]].forEach(([dx, dy, dz, k, rx, rz]) =>
      Sp(0.075 * s, 'leaf', x + dx * s, y + dy * s, z + dz * s, { part, scale: [k, k * 0.4, k * 1.45], rot: [rx, rz * 2.2, rz] }));
    for (const [dx, dy] of [[0, 0.24], [-0.05, 0.2], [0.05, 0.22]]) Cy(0.006 * s, 0.006 * s, 0.14 * s, 'leafDark', x + dx * s, y + dy * s, z, { part, seg: 6, cast: false });
    if (o.vine) {
      [[0.16, -0.06], [0.18, -0.2], [0.15, -0.36], [0.19, -0.5], [0.16, -0.66]].forEach(([dx, dy], i) =>
        Sp(0.06, 'leaf', x + dx, y + dy, z + 0.12, { part, scale: [0.9, 1.1, 0.35], rot: [0, 0, i % 2 ? 0.5 : -0.5] }));
      Cy(0.006, 0.006, 0.7, 'leafDark', x + 0.165, y - 0.33, z + 0.108, { part, seg: 6 });
    }
  }

  function mug(x, y, z, o = {}) {
    const s = o.s || 1, part = o.part, parent = o.parent;
    add(new THREE.CylinderGeometry(0.047 * s, 0.042 * s, 0.09 * s, 22), 'mug', x, y + 0.045 * s, z, { part, parent });
    add(new THREE.CylinderGeometry(0.0475 * s, 0.0475 * s, 0.014 * s, 22), 'mugBand', x, y + 0.058 * s, z, { part, parent, cast: false });
    add(new THREE.CylinderGeometry(0.04 * s, 0.04 * s, 0.004 * s, 20), 'tea', x, y + 0.088 * s, z, { part, parent, cast: false });
    add(new THREE.TorusGeometry(0.026 * s, 0.008 * s, 8, 16, Math.PI), 'mug', x + 0.047 * s, y + 0.045 * s, z, { part, parent, rot: [0, 0, -Math.PI / 2] });
  }

  // ---------------------------------------------------------------- people: clay puppets, about four heads tall
  function character(o) {
    const g = new THREE.Group();
    const part = o.part || 'char';
    const P = (geo, slot, x, y, z, oo = {}) => add(geo, slot, x, y, z, { ...oo, parent: g, part });
    const L = (a, b, r, slot, oo = {}) => limb(a, b, r, slot, { ...oo, parent: g, part });
    const k = o.k, belly = o.belly || 1, sit = o.pose === 'sit';
    // legs
    for (const s of [-1, 1]) {
      if (sit) {
        L([s * 0.1, 0.72, 0.0], [s * 0.1, 0.72, 0.3], 0.088, k.pants);
        L([s * 0.1, 0.71, 0.32], [s * 0.1, 0.36, 0.34], 0.078, k.pants);
        P(rbox(0.14, 0.085, 0.25, 0.04), k.shoes, s * 0.1, 0.3, 0.4, { rot: [0.25, 0, 0] });
      } else {
        L([s * 0.1, 0.74, 0], [s * 0.1 + s * 0.005, 0.15, 0], 0.086, k.pants);
        P(rbox(0.15, 0.09, 0.27, 0.04), k.shoes, s * 0.105, 0.048, 0.045, { rot: [0, s * 0.1, 0] });
      }
    }
    // body: a soft torso with a bit of a middle
    P(new THREE.CapsuleGeometry(0.195, 0.25, 8, 22), k.top, 0, 0.97, 0, { scale: [1.0 * belly, 1, 0.8 * belly] });
    P(new THREE.SphereGeometry(0.19, 22, 16), k.top, 0, 0.86, 0.02, { scale: [1.0 * belly, 0.82, 0.86 * belly] });
    if (k.shirt) {
      P(new THREE.SphereGeometry(0.075, 16, 12), k.shirt, 0, 1.105, 0.112, { scale: [0.82, 1.0, 0.5], cast: false });
      P(new THREE.TorusGeometry(0.082, 0.02, 8, 22), k.shirt, 0, 1.188, 0.008, { rot: [Math.PI / 2 - 0.18, 0, 0], cast: false });
      for (const s of [-1, 1]) L([s * 0.012, 0.8, 0.168 * belly], [s * 0.05, 1.13, 0.125], 0.012, k.trim || k.top, { cast: false });
    }
    if (k.buttons) for (const [y, z] of [[0.8, 0.172], [0.9, 0.168], [1.0, 0.152]]) P(new THREE.SphereGeometry(0.013, 10, 8), k.buttons, 0.04, y, z * belly, { cast: false });
    P(new THREE.CylinderGeometry(0.066, 0.075, 0.1, 16), k.skin, 0, 1.225, 0.0);
    // head, set a little forward, as people's are
    const hy = 1.42, hz = 0.012;
    P(new THREE.SphereGeometry(0.19, 36, 26), k.skin, 0, hy, hz, { scale: [0.97, 1.1, 1.0] });
    for (const s of [-1, 1]) {
      P(new THREE.SphereGeometry(0.042, 14, 10), k.skin, s * 0.186, hy - 0.015, hz - 0.01, { scale: [0.5, 1, 0.8] });
      P(new THREE.SphereGeometry(0.019, 12, 10), 'eye', s * 0.066, hy + 0.02, hz + 0.166, { cast: false });
      P(new THREE.CapsuleGeometry(0.0075, 0.042, 4, 8), k.brow || k.hair, s * 0.068, hy + 0.088, hz + 0.172, { rot: [0, 0, Math.PI / 2 - s * 0.16], cast: false });
    }
    P(new THREE.SphereGeometry(0.032, 14, 10), k.nose || k.skin, 0, hy - 0.022, hz + 0.186, { scale: [0.82, 1.15, 0.95], cast: false });
    P(new THREE.TorusGeometry(0.04, 0.0058, 6, 14, Math.PI * 0.4), 'mouth', 0, hy - 0.062, hz + 0.179, { rot: [0.32, 0, Math.PI + Math.PI * 0.3], cast: false });
    if (o.hair === 'part') {
      P(new THREE.SphereGeometry(0.198, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), k.hair, 0, hy + 0.03, hz - 0.018, { scale: [1.0, 1.1, 1.05], rot: [-0.36, 0, 0] });
      P(new THREE.SphereGeometry(0.1, 18, 12), k.hair, -0.035, hy + 0.178, hz + 0.085, { scale: [1.5, 0.42, 0.95], rot: [0.28, 0, 0.16] });
      P(new THREE.SphereGeometry(0.06, 14, 10), k.hair, 0.115, hy + 0.165, hz + 0.09, { scale: [1.0, 0.5, 0.9], rot: [0.2, 0, -0.5] });
    } else if (o.hair === 'bald') {
      P(new THREE.SphereGeometry(0.198, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), k.hair, 0, hy + 0.0, hz - 0.02, { scale: [1.01, 1.0, 1.03], rot: [-1.2, 0, 0] });
      P(new THREE.SphereGeometry(0.12, 18, 14), k.hair, 0, hy - 0.115, hz + 0.075, { scale: [1.12, 0.78, 0.85] });
    } else if (o.hair === 'cap') {
      P(new THREE.SphereGeometry(0.198, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), k.hair, 0, hy + 0.0, hz - 0.02, { scale: [1.0, 1.0, 1.02], rot: [-0.95, 0, 0] });
      P(new THREE.CylinderGeometry(0.19, 0.2, 0.1, 24), k.cap, 0, hy + 0.19, hz);
      P(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 20), k.cap, 0, hy + 0.15, hz + 0.17, { scale: [1.2, 1, 0.8] });
      P(rbox(0.1, 0.028, 0.03, 0.012), k.hair, 0, hy - 0.052, hz + 0.178, { cast: false });
    }
    if (o.glasses) {
      for (const s of [-1, 1]) {
        P(new THREE.TorusGeometry(0.046, 0.0036, 6, 28), 'wire', s * 0.066, hy + 0.02, hz + 0.186, { cast: false });
        L([s * 0.112, hy + 0.024, hz + 0.18], [s * 0.186, hy + 0.03, hz + 0.0], 0.003, 'wire', { cast: false });
      }
      P(rbox(0.042, 0.006, 0.006, 0.002), 'wire', 0, hy + 0.028, hz + 0.191, { cast: false });
    }
    // arms: shoulder, elbow, hand
    const arm = (s, e, h) => { L([s * 0.235, 1.13, 0], e, 0.062, k.top); L(e, h, 0.056, k.top); P(new THREE.SphereGeometry(0.058, 16, 12), k.skin, h[0], h[1], h[2], { scale: [1, 1.1, 1] }); };
    if (o.pose === 'wave') {
      arm(-1, [-0.275, 0.9, 0.02], [-0.27, 0.69, 0.07]); arm(1, [0.36, 1.05, 0.05], [0.4, 1.3, 0.08]);
    } else if (o.pose === 'relaxed') {
      arm(-1, [-0.275, 0.9, 0.0], [-0.265, 0.69, 0.05]); arm(1, [0.275, 0.9, 0.0], [0.265, 0.69, 0.05]);
    } else if (o.pose === 'paper') {
      arm(-1, [-0.3, 0.92, 0.08], [-0.16, 1.0, 0.24]); arm(1, [0.3, 0.92, 0.08], [0.16, 1.0, 0.24]);
      P(rbox(0.42, 0.28, 0.014, 0.004), 'paper', 0, 1.08, 0.27, { rot: [-0.4, 0, 0] });
    } else if (o.pose === 'placard') {
      arm(-1, [-0.31, 0.93, 0.07], [-0.225, 0.9, 0.2]); arm(1, [0.31, 0.93, 0.07], [0.225, 0.9, 0.2]);
      P(rbox(0.5, 0.3, 0.024, 0.008), 'boardEdge', 0, 0.93, 0.225, { rot: [-0.08, 0, 0] });
      const face = P(new THREE.PlaneGeometry(0.47, 0.27), 'board', 0, 0.931, 0.2385, { rot: [-0.08, 0, 0], cast: false, map: o.placard, still: true });
      face.userData.flat = true;
    } else if (sit) {
      arm(-1, [-0.28, 0.93, 0.08], [-0.1, 0.92, 0.25]); arm(1, [0.28, 0.93, 0.08], [0.1, 0.92, 0.25]);
      P(rbox(0.26, 0.18, 0.03, 0.006), k.book || 'book3', 0, 0.96, 0.275, { rot: [-0.75, 0, 0] });
    } else { // a mug held in both hands
      arm(-1, [-0.285, 0.91, 0.05], [-0.07, 0.97, 0.2]); arm(1, [0.285, 0.91, 0.05], [0.07, 0.97, 0.2]);
      mug(0, 0.95, 0.225, { parent: g, part });
    }
    root.add(g);
    return g;
  }

  Object.assign(K, { add, rbox, B, Cy, Sp, limb, wall, stub, bars, plant, mug, character });
  return K;
}

const NORMAN = { skin: 'nSkin', nose: 'nNose', hair: 'nHair', top: 'cardigan', trim: 'cardiganTrim', shirt: 'uniform', buttons: 'woodDark', pants: 'uniform2', shoes: 'slipper' };

// ------------------------------------------------------------------ C Block
export function buildScene(opts = {}) {
  const K = makeKit();
  const { add, B, Cy, Sp, limb, wall, stub, bars, plant, mug, character } = K;

  // shell: Norman's cell
  K.part = 'floor';
  add(new THREE.BoxGeometry(2.8, 0.2, 3.7), 'floor', 0, -0.1, 0.05, { still: true });
  wall('wallL', 'x', -1.4, -1.9, 1.9, 0, 2.9);
  wall('wallR', 'x', 1.4, -1.9, 1.9, 0, 2.9);
  const WX0 = -0.5, WX1 = 0.5, WY0 = 1.72, WY1 = 2.42;
  wall('wallBack', 'z', -1.8, -1.3, WX0, 0, 2.9);
  wall('wallBack', 'z', -1.8, WX1, 1.3, 0, 2.9);
  wall('wallBack', 'z', -1.8, WX0, WX1, 0, WY0);
  wall('wallBack', 'z', -1.8, WX0, WX1, WY1, 2.9);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) Cy(0.02, 0.02, WY1 - WY0, 'bars', x, (WY0 + WY1) / 2, -1.82, { part: 'wallBack', seg: 10 });
  B(1.12, 0.06, 0.34, 'sill', 0, WY0 - 0.03, -1.66, { part: 'wallBack', r: 0.015 });
  add(new THREE.PlaneGeometry(5.2, 3.9), 'sky', 0, 2.5, -3.4, { part: 'sky', cast: false, recv: false, map: opts.sky, still: true });
  add(new THREE.BoxGeometry(2.8, 0.2, 3.8), 'ceiling', 0, 3.0, 0, { part: 'ceiling', still: true });
  bars('front', 1.8, -1.3, 1.3, 2.9, { door: [-0.45, 0.55] });
  stub('wallR', 'x', 1.4, -1.9, 1.9); stub('wallL', 'x', -1.4, -1.9, 1.9); stub('wallBack', 'z', -1.8, -1.3, 1.3);
  B(2.6, 0.05, 0.1, 'bars', 0, 0.025, 1.8, { part: 'stub:front', r: 0.01 });

  // corridor
  K.part = 'corridor';
  add(new THREE.BoxGeometry(14, 0.2, 2.4), 'corrFloor', 0, -0.1, 3.1, { still: true });
  add(new THREE.BoxGeometry(14, 0.012, 0.09), 'line', 0, 0.004, 2.2, { cast: false, still: true });
  add(new THREE.BoxGeometry(14, 0.012, 0.09), 'line', 0, 0.004, 4.0, { cast: false, still: true });
  add(new THREE.BoxGeometry(14, 0.2, 2.4), 'ceiling', 0, 3.0, 3.1, { part: 'corrCeil', still: true });
  for (const x of [-3.4, 0.4, 4.2]) {
    B(1.3, 0.07, 0.26, 'fixture', x, 2.86, 3.1, { part: 'corrCeil', r: 0.02, cast: false });
    B(1.2, 0.04, 0.18, 'glowCool', x, 2.82, 3.1, { part: 'corrCeil', r: 0.015, cast: false, recv: false });
  }
  for (const cx of [-2.8, 2.8]) bars('sideFront', 1.8, cx - 1.3, cx + 1.3, 2.9);
  for (const px of [-4.2, 4.2]) wall('sidePiers', 'x', px, 1.7, 1.9, 0, 2.9);
  wall('sideBack', 'z', 1.55, -7, -1.5, 0, 2.9, 0.1, ['dark', 'dark', 'dark']);
  wall('sideBack', 'z', 1.55, 1.5, 7, 0, 2.9, 0.1, ['dark', 'dark', 'dark']);
  // the ends of the corridor: a wall, a steel door, a small wired window with a light on behind it
  for (const ex of [-7, 7]) {
    wall('corrEnd', 'x', ex, 1.9, 4.3, 0, 2.9);
    const sx = ex > 0 ? -1 : 1;
    B(0.08, 2.1, 1.0, 'steel', ex + sx * 0.12, 1.05, 3.1, { part: 'corrEnd', r: 0.02 });
    B(0.1, 0.34, 0.3, 'glowWarm', ex + sx * 0.13, 1.6, 3.1, { part: 'corrEnd', r: 0.01, cast: false, recv: false });
    B(0.02, 0.24, 0.6, 'paper', ex + sx * 0.11, 1.75, 2.25, { part: 'corrEnd', r: 0.002, cast: false });
  }

  // across the corridor
  K.part = 'opp';
  for (const cx of [-2.8, 0, 2.8]) bars('oppFront', 4.4, cx - 1.3, cx + 1.3, 2.9, cx === 0 ? { door: [-0.55, 0.45] } : {});
  for (const px of [-4.2, -1.4, 1.4, 4.2]) wall('oppWalls', 'x', px, 4.3, 8.0, 0, 2.9);
  wall('oppBack', 'z', 8.0, -4.2, 4.2, 0, 2.9);
  add(new THREE.BoxGeometry(8.6, 0.2, 3.8), 'floor', 0, -0.1, 6.2, { part: 'oppFloor', still: true });
  add(new THREE.BoxGeometry(8.6, 0.2, 3.8), 'ceiling', 0, 3.0, 6.2, { part: 'oppCeil', still: true });
  for (const px of [-4.2, -1.4, 1.4, 4.2]) stub('oppWalls', 'x', px, 4.3, 8.0);
  stub('oppBack', 'z', 8.0, -4.2, 4.2);
  // Walt's cell: a bed, a lot of books, a chessboard he plays against himself
  K.part = 'walt';
  B(0.85, 0.07, 1.9, 'steel', 0.85, 0.34, 6.6, { r: 0.02 });
  B(0.8, 0.15, 1.85, 'mattress', 0.85, 0.44, 6.6, { r: 0.05 });
  B(0.82, 0.17, 1.0, 'blanket2', 0.85, 0.455, 7.0, { r: 0.06 });
  B(0.24, 0.04, 1.6, 'wood', 1.2, 1.5, 6.4);
  B(0.24, 0.04, 1.6, 'wood', 1.2, 1.9, 6.4);
  const bookCols = ['book1', 'book2', 'book3', 'book4', 'book2', 'book1', 'book3', 'book4', 'book1', 'book3'];
  bookCols.forEach((s, i) => { B(0.16, 0.2 + (i % 3) * 0.03, 0.055, s, 1.2, 1.62 + (i % 3) * 0.015, 5.72 + i * 0.075, { r: 0.006 }); B(0.16, 0.22 - (i % 2) * 0.03, 0.055, bookCols[(i + 3) % 10], 1.2, 2.03 - (i % 2) * 0.015, 5.72 + i * 0.075, { r: 0.006 }); });
  Cy(0.2, 0.2, 0.5, 'wood', -0.55, 0.25, 5.6);
  B(0.36, 0.03, 0.36, 'chess', -0.55, 0.515, 5.6, { r: 0.005 });
  for (const [x, z] of [[-0.62, 5.55], [-0.5, 5.66], [-0.47, 5.5]]) Cy(0.022, 0.03, 0.09, 'paper', x, 0.575, z, { seg: 8 });
  Sp(0.07, 'glowWarm', -1.05, 2.3, 6.3, { cast: false, recv: false });
  Cy(0.16, 0.24, 0.2, 'paperShade', -1.05, 2.36, 6.3, { cast: false });

  // Norman's things
  K.part = 'props';
  // bed along the left wall
  B(0.88, 0.07, 1.92, 'steel', -0.84, 0.34, -0.72, { r: 0.02 });
  for (const [x, z] of [[-1.24, -1.64], [-0.44, -1.64], [-1.24, 0.2], [-0.44, 0.2]]) Cy(0.03, 0.03, 0.34, 'steel', x, 0.17, z, { seg: 10 });
  B(0.84, 0.16, 1.88, 'mattress', -0.84, 0.445, -0.72, { r: 0.06 });
  B(0.86, 0.18, 1.12, 'blanket', -0.84, 0.46, -0.33, { r: 0.07 });
  B(0.865, 0.185, 0.1, 'blanketStripe', -0.84, 0.46, -0.72, { r: 0.04 });
  B(0.865, 0.185, 0.05, 'blanketStripe', -0.84, 0.46, -0.6, { r: 0.02 });
  B(0.6, 0.15, 0.4, 'pillow', -0.86, 0.6, -1.4, { r: 0.07, rot: [0.08, 0, 0] });
  // slippers, side by side, because he is that sort of man
  if (!opts.wearingSlippers) {
    B(0.11, 0.07, 0.26, 'slipper', -0.26, 0.035, -0.02, { r: 0.035, rot: [0, 0.12, 0] });
    B(0.11, 0.07, 0.26, 'slipper', -0.12, 0.035, 0.0, { r: 0.035, rot: [0, 0.05, 0] });
  }
  K.part = 'onL';
  // shelf over the bed: the Book of Freedom, a snow globe, a radio
  B(0.24, 0.04, 1.15, 'wood', -1.18, 1.52, -0.75, { r: 0.008 });
  for (const z of [-1.2, -0.3]) B(0.2, 0.16, 0.03, 'woodDark', -1.2, 1.43, z, { r: 0.004 });
  [['book1', 0.25], ['book2', 0.21], ['book3', 0.23], ['book4', 0.19]].forEach(([s, h], i) => B(0.16, h, 0.05, s, -1.18, 1.54 + h / 2, -1.22 + i * 0.062, { r: 0.006, rot: [0, 0, (i - 1.5) * 0.02] }));
  B(0.17, 0.26, 0.07, 'bookFreedom', -1.17, 1.67, -0.93, { r: 0.008, rot: [0.22, 0, 0] });
  Cy(0.075, 0.085, 0.04, 'woodDark', -1.17, 1.56, -0.68);
  Sp(0.075, 'glass', -1.17, 1.645, -0.68);
  B(0.14, 0.15, 0.24, 'radio', -1.17, 1.615, -0.38, { r: 0.02 });
  Cy(0.045, 0.045, 0.01, 'radioDial', -1.095, 1.63, -0.42, { rot: [0, 0, Math.PI / 2], seg: 16, cast: false });
  Cy(0.005, 0.005, 0.3, 'steel', -1.2, 1.82, -0.28, { rot: [0.3, 0, 0], seg: 6 });
  // travel poster on the left wall, toward the door
  B(0.02, 0.78, 0.56, 'posterSky', -1.29, 1.72, 0.9, { r: 0.002, cast: false });
  add(new THREE.CircleGeometry(0.13, 28), 'posterSun', -1.277, 1.86, 0.96, { rot: [0, Math.PI / 2, 0], cast: false, recv: false, still: true });
  B(0.022, 0.26, 0.56, 'posterHill', -1.288, 1.46, 0.9, { r: 0.002, cast: false });
  B(0.023, 0.09, 0.56, 'posterBand', -1.287, 1.375, 0.9, { r: 0.002, cast: false });
  K.part = 'onBack';
  // postcards by the window: where he has been
  [['card1', -1.02, 1.52, 0.1], ['card2', -0.82, 1.6, -0.12], ['card3', -0.98, 1.3, -0.08], ['card4', -0.78, 1.36, 0.14], ['card2', 0.84, 1.5, 0.06]].forEach(([s, x, y, r]) => {
    B(0.19, 0.13, 0.012, s, x, y, -1.693, { r: 0.002, rot: [0, 0, r], cast: false });
    B(0.05, 0.022, 0.014, 'tape', x - 0.07 * Math.cos(r), y + 0.062, -1.69, { r: 0.002, rot: [0, 0, r + 0.5], cast: false });
  });
  // tally of days, kept low on the wall where the bed hides most of it
  for (let i = 0; i < 9; i++) B(0.008, 0.07, 0.006, 'scratch', -1.2 + i * 0.03 + (i > 4 ? 0.03 : 0), 0.82, -1.697, { r: 0, rot: [0, 0, (i % 3 - 1) * 0.06], cast: false });
  plant(0.18, WY0, -1.62, { vine: true });
  mug(-0.25, WY0, -1.62);                                   // a second mug, for company that has not come yet
  K.part = 'props';
  // desk and stool on the right wall
  B(0.52, 0.05, 1.0, 'wood', 1.03, 0.74, -0.55, { r: 0.012 });
  for (const [x, z] of [[0.82, -1.0], [1.24, -1.0], [0.82, -0.1], [1.24, -0.1]]) B(0.05, 0.72, 0.05, 'woodDark', x, 0.36, z, { r: 0.008 });
  Cy(0.17, 0.17, 0.05, 'wood', 0.5, 0.47, -0.42);
  for (const a of [0, 2.1, 4.2]) Cy(0.02, 0.02, 0.46, 'woodDark', 0.5 + Math.cos(a) * 0.11, 0.23, -0.42 + Math.sin(a) * 0.11, { seg: 8 });
  Cy(0.075, 0.085, 0.03, 'lampBody', 1.14, 0.78, -0.9);
  limb([1.14, 0.79, -0.9], [1.1, 1.08, -0.84], 0.014, 'lampBody');
  limb([1.1, 1.08, -0.84], [0.98, 1.16, -0.72], 0.014, 'lampBody');
  Cy(0.05, 0.11, 0.13, 'lampShade', 0.95, 1.13, -0.69, { rot: [0.5, 0, 0.35] });
  Sp(0.04, 'glowWarm', 0.94, 1.09, -0.675, { cast: false, recv: false });
  B(0.3, 0.012, 0.4, 'paper', 0.98, 0.772, -0.3, { r: 0.003, rot: [0, 0.18, 0] });
  B(0.24, 0.004, 0.05, 'ink', 0.975, 0.78, -0.42, { r: 0.001, rot: [0, 0.18, 0], cast: false });
  Cy(0.1, 0.09, 0.015, 'plate', 0.95, 0.775, -0.62);
  Cy(0.062, 0.066, 0.045, 'pastry', 0.95, 0.805, -0.62);
  add(new THREE.TorusGeometry(0.034, 0.012, 8, 20), 'icing', 0.95, 0.83, -0.62, { rot: [Math.PI / 2, 0, 0], cast: false });
  B(0.15, 0.2, 0.1, 'paperBag', 1.17, 0.865, -0.6, { r: 0.012, rot: [0, 0.3, 0.04] });
  K.part = 'onR';
  // the board over the desk: cards and string. A plan, or possibly a shopping list.
  B(0.03, 0.62, 0.9, 'woodDark', 1.29, 1.72, -0.5, { r: 0.004, cast: false });
  B(0.035, 0.56, 0.84, 'cork', 1.285, 1.72, -0.5, { r: 0.004, cast: false });
  [['card2', 1.86, -0.78], ['paper', 1.84, -0.48], ['card1', 1.6, -0.7], ['paper', 1.58, -0.36], ['card4', 1.8, -0.2]].forEach(([s, y, z], i) =>
    B(0.012, 0.13, 0.17, s, 1.262, y, z, { r: 0.002, rot: [(i % 2 ? 0.08 : -0.06), 0, 0], cast: false }));
  const str = (a, b) => limb([1.255, a[0], a[1]], [1.255, b[0], b[1]], 0.005, 'string', { cast: false });
  str([1.86, -0.78], [1.84, -0.48]); str([1.84, -0.48], [1.6, -0.7]); str([1.84, -0.48], [1.8, -0.2]); str([1.6, -0.7], [1.58, -0.36]);
  B(0.02, 0.44, 0.34, 'mirror', 1.29, 1.5, -1.5, { r: 0.004, cast: false });
  K.part = 'props';
  // steel sink in the back corner
  B(0.36, 0.14, 0.42, 'steel', 1.12, 0.84, -1.5, { r: 0.03 });
  Cy(0.045, 0.045, 0.78, 'steel', 1.18, 0.39, -1.52, { seg: 12 });
  Cy(0.035, 0.03, 0.09, 'mug', 1.2, 0.955, -1.62);
  limb([1.2, 0.97, -1.62], [1.17, 1.1, -1.6], 0.008, 'string', { cast: false });
  // rug
  B(1.15, 0.03, 1.55, 'rug', 0.3, 0.015, 0.6, { r: 0.012, cast: false });
  for (const z of [0.02, 0.32, 0.88, 1.18]) B(1.152, 0.032, 0.08, 'rugStripe', 0.3, 0.015, z, { r: 0.012, cast: false });
  // today's paper, slid under the door
  B(0.34, 0.012, 0.24, 'paper', -0.62, 0.008, 1.52, { r: 0.003, rot: [0, 0.35, 0] });
  B(0.26, 0.004, 0.04, 'ink', -0.6, 0.016, 1.45, { r: 0.001, rot: [0, 0.35, 0], cast: false });

  // people
  const norman = character({ pose: opts.normanPose || 'mug', hair: 'part', glasses: true, part: 'norman', k: NORMAN });
  norman.position.set(0.2, 0.03, 0.5);
  const walt = character({ pose: 'sit', hair: 'bald', part: 'walt', k: { skin: 'wSkin', hair: 'wHair', brow: 'wHair', top: 'uniform', pants: 'uniform2', shoes: 'shoe' } });
  walt.position.set(0.72, -0.13, 6.25); walt.rotation.y = Math.PI * 1.22;
  const doyle = character({ pose: 'paper', hair: 'cap', belly: 1.14, part: 'doyle', k: { skin: 'dSkin', hair: 'dHair', cap: 'guard', top: 'guard', shirt: 'guardShirt', pants: 'guard2', shoes: 'shoe' } });
  doyle.position.set(-2.15, 0, 3.15); doyle.rotation.y = Math.PI * 0.42;

  return { ...K, norman, walt, doyle };
}

// ------------------------------------------------------------------ intake: the wall everyone is photographed against
export function buildIntake(opts = {}) {
  const K = makeKit();
  const { add, B, Cy, Sp, limb, character } = K;
  K.part = 'set';
  add(new THREE.BoxGeometry(7, 0.2, 5), 'floor', 0, -0.1, 0.8, { still: true });
  add(new THREE.BoxGeometry(7, 1.15, 0.2), 'wallLo', 0, 0.575, -0.9, { still: true });
  add(new THREE.BoxGeometry(7, 0.07, 0.214), 'wallTrim', 0, 1.185, -0.9, { still: true });
  add(new THREE.BoxGeometry(7, 2.3, 0.2), 'wallHi', 0, 2.37, -0.9, { still: true });
  // height lines: painted by hand, a long time ago, not quite level
  for (let i = 0; i <= 12; i++) {
    const y = 0.9 + i * 0.1, long = i % 5 === 0;
    B(long ? 2.3 : 1.7, long ? 0.012 : 0.007, 0.004, 'chart', (long ? 0 : 0.02) + (i % 2 ? 0.01 : -0.01), y + (i % 3 - 1) * 0.002, -0.797, { r: 0, cast: false, rot: [0, 0, (i % 4 - 1.5) * 0.0012] });
  }
  // where to stand
  for (const s of [-1, 1]) B(0.13, 0.004, 0.27, 'line', s * 0.12, 0.003, -0.02, { r: 0.05, cast: false, rot: [0, s * 0.12, 0] });
  // a clock that is slightly wrong
  Cy(0.17, 0.17, 0.04, 'steel', 1.02, 2.02, -0.78, { rot: [Math.PI / 2, 0, 0], seg: 28 });
  Cy(0.15, 0.15, 0.042, 'paper', 1.02, 2.02, -0.776, { rot: [Math.PI / 2, 0, 0], seg: 28, cast: false });
  limb([1.02, 2.02, -0.75], [1.02, 2.12, -0.75], 0.006, 'ink', { cast: false });
  limb([1.02, 2.02, -0.75], [1.08, 1.98, -0.75], 0.006, 'ink', { cast: false });
  // a notice, and a second notice correcting it
  B(0.26, 0.34, 0.008, 'paper', -1.0, 1.72, -0.795, { r: 0.002, rot: [0, 0, 0.02], cast: false });
  B(0.2, 0.012, 0.01, 'ink', -1.0, 1.84, -0.79, { r: 0, cast: false });
  for (let i = 0; i < 5; i++) B(0.2 - (i % 2) * 0.04, 0.006, 0.01, 'scratch', -1.0 - (i % 2) * 0.02, 1.78 - i * 0.035, -0.79, { r: 0, cast: false });
  B(0.17, 0.1, 0.009, 'card2', -0.93, 1.5, -0.79, { r: 0.002, rot: [0, 0, -0.07], cast: false });
  const norman = character({ pose: opts.normanPose || 'placard', hair: 'part', glasses: true, part: 'norman', k: NORMAN, placard: opts.placard });
  norman.position.set(0, 0, 0);
  return { ...K, norman };
}

// ------------------------------------------------------------------ small still lifes: icons and things for the journal
export function buildStill(name, opts = {}) {
  const K = makeKit();
  const { add, B, Cy, Sp, limb, plant, mug, character } = K;
  K.part = 'set';
  const backdrop = (floorSlot = 'iconGround', wallSlot = 'iconWall') => {
    if (opts.bare) return;
    add(new THREE.BoxGeometry(8, 0.2, 8), floorSlot, 0, -0.1, 0, { still: true });
    add(new THREE.BoxGeometry(8, 6, 0.2), wallSlot, 0, 2.5, -1.2, { still: true });
  };
  const barRow = (z, xs, h = 2.4, r = 0.035) => { for (const x of xs) Cy(r, r, h, 'bars', x, h / 2, z, { seg: 14 }); };
  let norman;
  if (name === 'window') {            // a lit window in a dark wall, and what is on its sill
    add(new THREE.BoxGeometry(4, 4, 0.2), 'iconWall', 0, 1.0, -0.1, { still: true });
    add(new THREE.PlaneGeometry(0.92, 0.92), 'sky', 0, 1.0, 0.002, { cast: false, recv: false, still: true });
    for (const [x, y, w, h] of [[0, 1.5, 1.1, 0.09], [0, 0.5, 1.1, 0.09], [-0.5, 1.0, 0.09, 1.09], [0.5, 1.0, 0.09, 1.09]]) B(w, h, 0.1, 'sill', x, y, 0.04, { r: 0.02 });
    B(1.24, 0.08, 0.3, 'sill', 0, 0.47, 0.14, { r: 0.02 });
    for (const x of [-0.27, 0, 0.27]) Cy(0.034, 0.034, 0.96, 'bars', x, 1.0, 0.03, { seg: 14 });
    plant(0.16, 0.51, 0.17, { s: 1.5 });
  } else if (name === 'slippers') {   // his slippers, seen through the bars
    backdrop('floor', 'wallLo');
    B(1.5, 0.03, 1.0, 'rug', 0, 0.015, 0.1, { r: 0.012, cast: false });
    for (const z of [-0.2, 0.1, 0.4]) B(1.502, 0.032, 0.07, 'rugStripe', 0, 0.015, z, { r: 0.012, cast: false });
    for (const [x, r] of [[-0.2, 0.16], [0.2, -0.08]]) {
      B(0.3, 0.19, 0.68, 'slipper', x, 0.095, 0.1, { r: 0.09, rot: [0, r, 0] });
      B(0.23, 0.07, 0.3, 'slipperIn', x - Math.sin(r) * 0.16, 0.17, 0.1 - 0.16, { r: 0.03, rot: [0, r, 0], cast: false });
    }
    barRow(0.62, [-0.5, 0, 0.5], 2.4, 0.03);
  } else if (name === 'plant') {      // the plant, the bars, the sky
    add(new THREE.PlaneGeometry(6, 6), 'sky', 0, 1.2, -1.4, { cast: false, recv: false, still: true });
    B(3.2, 0.12, 0.8, 'sill', 0, 0.06, 0, { r: 0.03 });
    barRow(-0.28, [-0.52, -0.17, 0.17, 0.52], 2.6, 0.036);
    plant(0, 0.12, 0.06, { s: 2.3 });
  } else if (name === 'mug') {        // tea, on the sill
    add(new THREE.PlaneGeometry(6, 6), 'sky', 0, 1.2, -1.4, { cast: false, recv: false, still: true });
    B(3.2, 0.12, 0.8, 'sill', 0, 0.06, 0, { r: 0.03 });
    barRow(-0.28, [-0.52, -0.17, 0.17, 0.52], 2.6, 0.036);
    mug(0, 0.12, 0.08, { s: 4.4 });
    // steam, rolled out of clay like everything else
    for (let i = 0; i < 16; i++) { const t0 = i / 16, t1 = (i + 1) / 16, f = (t) => [Math.sin(t * 7.2) * 0.055 * (0.5 + t), 0.56 + t * 0.52];
      const a = f(t0), b = f(t1); limb([a[0], a[1], 0.08], [b[0], b[1], 0.08], 0.02 * (1 - t0 * 0.45), 'steam', { cast: false }); }
  } else if (name === 'face' || name === 'peek') {
    add(new THREE.BoxGeometry(6, 6, 0.2), 'iconWall', 0, 1.4, -0.5, { still: true });
    norman = character({ pose: 'relaxed', hair: 'part', glasses: true, part: 'norman', k: NORMAN });
    if (name === 'peek') B(3, 1.2, 0.3, 'boardEdge', 0, 0.74, 0.25, { r: 0.03 });
  } else if (name === 'pastry') {
    backdrop();
    Cy(0.3, 0.27, 0.04, 'plate', 0, 0.02, 0);
    Cy(0.18, 0.19, 0.12, 'pastry', 0, 0.1, 0);
    add(new THREE.TorusGeometry(0.1, 0.03, 8, 22), 'icing', 0, 0.165, 0, { rot: [Math.PI / 2, 0, 0], cast: false });
    add(new THREE.TorusGeometry(0.04, 0.026, 8, 18), 'icing', 0, 0.17, 0, { rot: [Math.PI / 2, 0, 0], cast: false });
  } else if (name === 'pot') {
    backdrop();
    plant(0, 0, 0, { s: 2.2 });
  } else if (name === 'cup') {
    backdrop();
    mug(0, 0, 0, { s: 4 });
  }
  return { ...K, norman };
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
  card1: '#7fb7c9', card2: '#f0a35e', card3: '#9bc48b', card4: '#e98b8b', chess: '#d8cfba', tape: '#e9dfbf', scratch: '#6f8272', chart: '#5d6e66',
  pot: '#c4683f', soil: '#4a3a2e', leaf: '#5f9d57', leafDark: '#3f7343', mug: '#f0ead9', mugBand: '#6d8cab', tea: '#9a5b34', steam: '#f6f1e4',
  lampBody: '#3f6f77', lampShade: '#e6b84f', paperShade: '#f0dcae', mirror: '#bcd3d6',
  rug: '#c4573d', rugStripe: '#edd9b2', slipper: '#9a3f3a', slipperIn: '#e9dcc0', shoe: '#3a3533',
  nSkin: '#dcab8b', nNose: '#d39a7c', nHair: '#57402f', cardigan: '#ad8a4a', cardiganTrim: '#8e6f37', uniform: '#93a9bd', uniform2: '#6f8aa3', eye: '#26221f', mouth: '#8a4b3c', wire: '#2f2c2b',
  wSkin: '#c99672', wHair: '#f1eee6', dSkin: '#e0b494', dHair: '#5b4636', guard: '#34455e', guard2: '#2b3950', guardShirt: '#c9d3dc',
  board: '#ffffff', boardEdge: '#1f1f1f', iconWall: '#2f4a45', iconGround: '#d9d2bf', iconLedge: '#2f4a45',
};
