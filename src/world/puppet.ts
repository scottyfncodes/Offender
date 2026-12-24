// Clay puppets, about four heads tall, and how they hold themselves.
// Nothing here is keyframed. A puppet is a few jointed lumps; its character is in how those joints
// are driven: Norman shuffles in slippers with both hands round a mug, looks at whatever is near him,
// blinks, sips, and settles when he stops.
import * as THREE from 'three';
import { Builder } from './handmade';
import { mugInto } from './set';

const STROLL = 1.55;                     // the pace, in his own size, at which his walk is a full walk

type V3 = [number, number, number];
interface Slots { skin: string; nose?: string; hair: string; brow?: string; top: string; trim?: string; shirt?: string; buttons?: string; pants: string; shoes: string; cap?: string; }
interface Spec { k: Slots; hair: 'part' | 'bald' | 'cap'; glasses?: boolean; belly?: number; tash?: boolean; pose: 'mug' | 'paper' | 'sit' | 'torch'; seed: number; }

export type Gesture = 'water' | 'reach' | 'bend' | 'nod' | 'sip';
const GESTURE_TIME: Record<Gesture, number> = { water: 1.7, reach: 0.8, bend: 1.3, nod: 0.8, sip: 2.6 };

export interface Puppet {
  root: THREE.Group; body: THREE.Group; torso: THREE.Group; head: THREE.Group; arms: THREE.Group; eyes: THREE.Object3D;
  legL: THREE.Group | null; legR: THREE.Group | null; swing: THREE.Group | null; key: THREE.Object3D | null;
  spec: Spec;
  // how he is carrying himself right now
  phase: number; moving: number; lean: number; leanV: number; headYaw: number; headPitch: number; blink: number; nextBlink: number;
  gesture: Gesture | null; gestureT: number; nextSip: number; shift: number; t: number;
  yawWas: number; spin: number; feet: number;   // how fast he is turning, and how busy his feet are
}

const HY = 1.42, HZ = 0.012, HIP = 0.74, NECK = 1.24, SHOULDER = 1.13;

function make(spec: Spec): Puppet {
  const { k } = spec, belly = spec.belly ?? 1, sit = spec.pose === 'sit';
  const root = new THREE.Group(), body = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(), arms = new THREE.Group(), eyes = new THREE.Group();
  body.position.y = HIP; root.add(body);
  torso.position.y = 0.06; body.add(torso);                         // torso pivots just above the hips
  head.position.set(0, NECK - HIP - 0.06, 0); torso.add(head);
  arms.position.set(0, SHOULDER - HIP - 0.06, 0); torso.add(arms);
  eyes.position.set(0, HY + 0.02 - NECK, HZ + 0.166); head.add(eyes);
  const B = (origin: V3) => new Builder(origin, 0.006, spec.seed);

  // legs
  let legL: THREE.Group | null = null, legR: THREE.Group | null = null;
  if (sit) {
    const lb = B([0, 0, 0]);
    for (const s of [-1, 1]) {
      lb.limb([s * 0.1, 0.72, 0.0], [s * 0.1, 0.72, 0.3], 0.088, k.pants);
      lb.limb([s * 0.1, 0.71, 0.32], [s * 0.1, 0.36, 0.34], 0.078, k.pants);
      lb.box(0.14, 0.085, 0.25, k.shoes, s * 0.1, 0.3, 0.4, { r: 0.04, rot: [0.25, 0, 0] });
    }
    lb.build(root);
  } else {
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 0.1, HIP, 0); root.add(g);
      const lb = B([s * 0.1, HIP, 0]);
      lb.limb([s * 0.1, 0.74, 0], [s * 0.105, 0.15, 0], 0.086, k.pants);
      lb.box(0.15, 0.09, 0.27, k.shoes, s * 0.105, 0.048, 0.045, { r: 0.04, rot: [0, s * 0.1, 0] });
      lb.build(g);
      if (s < 0) legL = g; else legR = g;
    }
  }
  // torso: soft, with a bit of a middle
  const tb = B([0, HIP + 0.06, 0]);
  tb.add(new THREE.CapsuleGeometry(0.195, 0.25, 6, 18), k.top, 0, 0.97, 0, { scale: [belly, 1, 0.8 * belly] });
  tb.ball(0.19, k.top, 0, 0.86, 0.02, { scale: [belly, 0.82, 0.86 * belly] });
  if (k.shirt) {
    tb.ball(0.075, k.shirt, 0, 1.105, 0.112, { scale: [0.82, 1.0, 0.5], seg: 12 });
    tb.add(new THREE.TorusGeometry(0.082, 0.02, 6, 18), k.shirt, 0, 1.188, 0.008, { rot: [Math.PI / 2 - 0.18, 0, 0] });
    for (const s of [-1, 1]) tb.limb([s * 0.012, 0.8, 0.168 * belly], [s * 0.05, 1.13, 0.125], 0.012, k.trim ?? k.top);
  }
  if (k.buttons) for (const [y, z] of [[0.8, 0.172], [0.9, 0.168], [1.0, 0.152]]) tb.ball(0.013, k.buttons, 0.04, y, z * belly, { seg: 8 });
  tb.cyl(0.066, 0.075, 0.1, k.skin, 0, 1.225, 0, { seg: 12 });
  tb.build(torso);
  // head, set a little forward, as people's are
  const hb = B([0, NECK, 0]);
  hb.ball(0.19, k.skin, 0, HY, HZ, { scale: [0.97, 1.1, 1.0], seg: 28 });
  for (const s of [-1, 1]) {
    hb.ball(0.042, k.skin, s * 0.186, HY - 0.015, HZ - 0.01, { scale: [0.5, 1, 0.8], seg: 10 });
    hb.add(new THREE.CapsuleGeometry(0.0075, 0.042, 3, 6), k.brow ?? k.hair, s * 0.068, HY + 0.088, HZ + 0.172, { rot: [0, 0, Math.PI / 2 - s * 0.16] });
  }
  hb.ball(0.032, k.nose ?? k.skin, 0, HY - 0.022, HZ + 0.186, { scale: [0.82, 1.15, 0.95], seg: 12 });
  hb.add(new THREE.TorusGeometry(0.04, 0.0058, 5, 12, Math.PI * 0.4), 'mouth', 0, HY - 0.062, HZ + 0.179, { rot: [0.32, 0, Math.PI + Math.PI * 0.3] });
  if (spec.hair === 'part') {
    hb.add(new THREE.SphereGeometry(0.198, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), k.hair, 0, HY + 0.03, HZ - 0.018, { scale: [1.0, 1.1, 1.05], rot: [-0.36, 0, 0] });
    hb.ball(0.1, k.hair, -0.035, HY + 0.178, HZ + 0.085, { scale: [1.5, 0.42, 0.95], rot: [0.28, 0, 0.16], seg: 14 });
    hb.ball(0.06, k.hair, 0.115, HY + 0.165, HZ + 0.09, { scale: [1.0, 0.5, 0.9], rot: [0.2, 0, -0.5], seg: 12 });
  } else if (spec.hair === 'bald') {
    hb.add(new THREE.SphereGeometry(0.198, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), k.hair, 0, HY, HZ - 0.02, { scale: [1.01, 1.0, 1.03], rot: [-1.2, 0, 0] });
    hb.ball(0.12, k.hair, 0, HY - 0.115, HZ + 0.075, { scale: [1.12, 0.78, 0.85], seg: 14 });
  } else {
    hb.add(new THREE.SphereGeometry(0.198, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), k.hair, 0, HY, HZ - 0.02, { scale: [1.0, 1.0, 1.02], rot: [-0.95, 0, 0] });
    hb.cyl(0.19, 0.2, 0.1, k.cap!, 0, HY + 0.19, HZ, { seg: 20 });
    hb.cyl(0.13, 0.13, 0.02, k.cap!, 0, HY + 0.15, HZ + 0.17, { scale: [1.2, 1, 0.8], seg: 16 });
    if (spec.tash !== false) hb.box(0.1, 0.028, 0.03, k.hair, 0, HY - 0.052, HZ + 0.178, { r: 0.012 });
  }
  if (spec.glasses) {
    for (const s of [-1, 1]) {
      hb.add(new THREE.TorusGeometry(0.046, 0.0036, 5, 22), 'wire', s * 0.066, HY + 0.02, HZ + 0.186);
      hb.limb([s * 0.112, HY + 0.024, HZ + 0.18], [s * 0.186, HY + 0.03, HZ], 0.003, 'wire');
    }
    hb.box(0.042, 0.006, 0.006, 'wire', 0, HY + 0.028, HZ + 0.191, { r: 0.002 });
  }
  hb.build(head);
  const eb = B([0, HY + 0.02, HZ + 0.166]);
  for (const s of [-1, 1]) eb.ball(0.019, 'eye', s * 0.066, HY + 0.02, HZ + 0.166, { seg: 10 });
  eb.build(eyes, false);
  // arms: two straight lumps each, and whatever they are holding
  const ab = B([0, SHOULDER, 0]);
  const arm = (s: number, e: V3, h: V3) => { ab.limb([s * 0.235, SHOULDER, 0], e, 0.062, k.top); ab.limb(e, h, 0.056, k.top); ab.ball(0.058, k.skin, h[0], h[1], h[2], { scale: [1, 1.1, 1], seg: 12 }); };
  let swing: THREE.Group | null = null, key: THREE.Object3D | null = null;
  if (spec.pose === 'torch') {                                            // one arm holds the torch out, the other is free to swing
    arm(1, [0.3, 0.9, 0.1], [0.2, 0.98, 0.34]);
    ab.cyl(0.03, 0.026, 0.2, 'torch', 0.2, 0.99, 0.43, { rot: [Math.PI / 2, 0, 0], seg: 10 }); ab.cyl(0.05, 0.032, 0.06, 'torch', 0.2, 0.99, 0.55, { rot: [Math.PI / 2, 0, 0], seg: 12 });
    swing = new THREE.Group(); swing.position.set(-0.235, SHOULDER - HIP - 0.06, 0); torso.add(swing);
    const sb = B([-0.235, SHOULDER, 0]); sb.limb([-0.235, SHOULDER, 0], [-0.29, 0.92, 0.02], 0.062, k.top); sb.limb([-0.29, 0.92, 0.02], [-0.28, 0.74, 0.1], 0.056, k.top); sb.ball(0.058, k.skin, -0.28, 0.7, 0.12, { seg: 12 }); sb.build(swing);
    const kg = new THREE.Group(); kg.position.set(0.16, 0.02, -0.2); body.add(kg); key = kg;                  // the key hangs where he cannot see it
    const kb = new Builder([0, 0, 0], 0.002, 3); kb.add(new THREE.TorusGeometry(0.075, 0.016, 6, 16), 'keyGold', 0, 0, 0); kb.limb([0, -0.07, 0], [0, -0.24, 0], 0.018, 'keyGold'); kb.box(0.07, 0.03, 0.02, 'keyGold', 0.035, -0.2, 0, { r: 0.004 }); kb.box(0.055, 0.03, 0.02, 'keyGold', 0.03, -0.25, 0, { r: 0.004 });
    for (const m of kb.build(kg).values()) m.material.glow.value = 0.9;
  } else if (spec.pose === 'paper') {
    arm(-1, [-0.3, 0.92, 0.08], [-0.16, 1.0, 0.24]); arm(1, [0.3, 0.92, 0.08], [0.16, 1.0, 0.24]);
    ab.box(0.42, 0.28, 0.014, 'paper', 0, 1.08, 0.27, { r: 0.004, rot: [-0.4, 0, 0] });
    for (const y of [1.13, 1.08, 1.03]) ab.box(0.34, 0.012, 0.004, 'ink', 0, y, 0.279 - (y - 1.08) * 0.42, { r: 0, rot: [-0.4, 0, 0] });
  } else if (sit) {
    arm(-1, [-0.28, 0.93, 0.08], [-0.1, 0.92, 0.25]); arm(1, [0.28, 0.93, 0.08], [0.1, 0.92, 0.25]);
    ab.box(0.26, 0.18, 0.03, 'book3', 0, 0.96, 0.275, { r: 0.006, rot: [-0.75, 0, 0] });
  } else {
    arm(-1, [-0.285, 0.91, 0.05], [-0.07, 0.97, 0.2]); arm(1, [0.285, 0.91, 0.05], [0.07, 0.97, 0.2]);
    mugInto(ab, 0, 0.95, 0.225);
  }
  ab.build(arms);

  return { root, body, torso, head, arms, eyes, legL, legR, swing, key, spec, phase: 0, moving: 0, lean: 0, leanV: 0, headYaw: 0, headPitch: 0,
    blink: 0, nextBlink: 1 + spec.seed % 3, gesture: null, gestureT: 0, nextSip: 9 + spec.seed, shift: 0, t: spec.seed * 1.7, yawWas: NaN, spin: 0, feet: 0 };
}

export const makeNorman = () => make({ pose: 'mug', hair: 'part', glasses: true, seed: 1,
  k: { skin: 'nSkin', nose: 'nNose', hair: 'nHair', top: 'cardigan', trim: 'cardiganTrim', shirt: 'uniform', buttons: 'woodDark', pants: 'uniform2', shoes: 'slipper' } });
export const makeDoyle = () => make({ pose: 'paper', hair: 'cap', belly: 1.14, seed: 2,
  k: { skin: 'dSkin', hair: 'dHair', cap: 'guard', top: 'guard', shirt: 'guardShirt', pants: 'guard2', shoes: 'shoe' } });
/** The night shift. They are all somebody. */
const SHIFT: { skin: string; hair: string; belly: number; tash: boolean }[] = [
  { skin: 'dSkin', hair: 'dHair', belly: 1.14, tash: true }, { skin: 'skin3', hair: 'hairB', belly: 0.96, tash: false }, { skin: 'wSkin', hair: 'hairG', belly: 1.24, tash: true }, { skin: 'skin4', hair: 'hairB', belly: 1.05, tash: true }, { skin: 'nSkin', hair: 'peg', belly: 0.9, tash: false },
];
export const makeGuard = (n: number) => { const w = SHIFT[n % SHIFT.length]; return make({ pose: 'torch', hair: 'cap', belly: w.belly, tash: w.tash, seed: 4 + n, k: { skin: w.skin, hair: w.hair, cap: 'guard', top: 'guard', shirt: 'guardShirt', pants: 'guard2', shoes: 'shoe' } }); };
export const makeWalt = () => make({ pose: 'sit', hair: 'bald', seed: 3,
  k: { skin: 'wSkin', hair: 'wHair', brow: 'wHair', top: 'uniform', pants: 'uniform2', shoes: 'shoe' } });

export function gesture(p: Puppet, g: Gesture): void { p.gesture = g; p.gestureT = 0; }

const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const bell = (u: number) => Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);                 // out and back
const hold = (u: number, edge = 0.25) => { const k = Math.max(0, Math.min(1, u / edge, (1 - u) / edge)); return k * k * (3 - 2 * k); };   // up, stay, down

export interface Drive {
  speed: number;                       // m/s over the ground
  look?: { x: number; y: number; z: number } | null;   // something in the world worth looking at
  still?: boolean;                     // in conversation or reading: no fidgets
  lead?: number;                       // radians between where he faces and where he is about to go: the head gets there first
  creep?: number;                      // 0..1: bent at the knee, trying not to be there
  dash?: number;                       // 0..1: running for it
}

/** Moves a puppet's joints for this frame. Returns true on the frames a foot lands. */
export function animate(p: Puppet, dt: number, d: Drive): boolean {
  p.t += dt;
  const walking = p.legL !== null;
  const target = Math.min(1, d.speed / STROLL);
  p.moving = damp(p.moving, target, 14, dt);
  let step = false;
  // how fast he is turning: a person turning on the spot steps round, he does not rotate like a turntable
  const facing = p.root.rotation.y;
  if (dt > 0 && !Number.isNaN(p.yawWas)) { let dy = facing - p.yawWas; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; p.spin = damp(p.spin, dy / dt, 18, dt); }
  p.yawWas = facing; const turning = Math.min(1, Math.abs(p.spin) / 6);

  // feet: small, quick, slippered steps; the rate follows the ground speed so they never slide
  if (walking) {
    const before = p.phase;
    p.feet = damp(p.feet, Math.max(p.moving, turning * 0.45), 16, dt);
    p.phase += (d.speed + turning * 0.9) * dt * 6.6 / (1 + 0.16 * d.speed);
    if (Math.floor(before / Math.PI) !== Math.floor(p.phase / Math.PI) && d.speed > 0.25) step = true;
    const swing = Math.sin(p.phase) * (0.52 + 0.4 * (d.dash ?? 0)) * p.feet;
    p.legL!.rotation.x = swing; p.legR!.rotation.x = -swing;
    if (p.feet < 0.02) p.phase = damp(p.phase, Math.round(p.phase / Math.PI) * Math.PI, 10, dt);   // feet come together when he stops
  }

  // weight: a spring that leans into a start and rocks back on a stop
  const wantLean = p.moving * (0.085 + 0.14 * (d.creep ?? 0) + 0.24 * (d.dash ?? 0));
  for (let left = dt; left > 1e-6; left -= 1 / 90) {                 // small steps: a spring must never be asked to take a long one
    const h = Math.min(left, 1 / 90);
    p.leanV += ((wantLean - p.lean) * 90 - p.leanV * 11) * h; p.lean += p.leanV * h;
  }
  p.lean = Math.max(-0.12, Math.min(0.42, p.lean));
  const bob = walking ? Math.abs(Math.sin(p.phase)) * (0.018 + 0.06 * (d.dash ?? 0)) * p.moving : 0;
  const breath = Math.sin(p.t * 1.5) * 0.5 + 0.5;
  p.shift = damp(p.shift, d.still || p.moving > 0.1 ? 0 : Math.sin(p.t * 0.31) * 0.03, 2, dt);         // shifts from foot to foot when idle
  p.body.position.y = HIP + bob - Math.abs(p.shift) * 0.1 - 0.07 * (d.creep ?? 0) * p.moving;
  p.body.position.x = p.shift * 0.5;
  p.body.rotation.z = (walking ? Math.sin(p.phase) * 0.045 * p.feet : 0) + p.shift * 0.5 - Math.max(-0.05, Math.min(0.05, p.spin * p.moving * 0.02));             // the waddle
  p.torso.rotation.x = p.lean;
  p.torso.scale.set(1 + breath * 0.012, 1 + breath * 0.008, 1 + breath * 0.02);

  // gestures: one at a time, each an out-and-back
  let armsX = 0, torsoX = 0, headX = 0, armsY = 0;
  if (p.gesture) {
    p.gestureT += dt;
    const u = p.gestureT / GESTURE_TIME[p.gesture];
    if (u >= 1) p.gesture = null;
    else if (p.gesture === 'sip') { const h = hold(u, 0.3); armsX = -1.32 * h; headX = -0.16 * h * (0.6 + 0.4 * Math.sin(u * 14)); }
    else if (p.gesture === 'water') { const h = hold(u, 0.22); torsoX = 0.2 * h; armsX = -0.75 * h; armsY = 0.02 * Math.sin(u * 20) * h; headX = 0.1 * h; }
    else if (p.gesture === 'reach') { armsX = -0.55 * bell(u); torsoX = 0.06 * bell(u); }
    else if (p.gesture === 'bend') { const h = hold(u, 0.3); torsoX = 0.42 * h; headX = 0.25 * h; armsX = -0.3 * h; }
    else if (p.gesture === 'nod') { headX = 0.22 * Math.sin(u * Math.PI * 2) * (1 - u); }
  } else if (p.spec.pose === 'mug' && !d.still && p.moving < 0.02) {
    p.nextSip -= dt;
    if (p.nextSip <= 0) { gesture(p, 'sip'); p.nextSip = 14 + (Math.sin(p.t * 7.3) * 0.5 + 0.5) * 12; }
  }
  p.torso.rotation.x += torsoX;
  p.arms.rotation.x = armsX + (walking ? Math.sin(p.phase * 2) * 0.02 * p.moving : 0) - p.lean * 0.6;   // the mug stays level
  p.arms.position.z = armsY;
  if (p.swing) p.swing.rotation.x = -Math.sin(p.phase) * (0.5 + 0.7 * (d.dash ?? 0)) * p.moving - (d.dash ?? 0) * 0.5;

  // head: looks at what is near; otherwise looks about, slowly
  let wy = 0, wp = p.spec.pose === 'paper' || p.spec.pose === 'sit' ? 0.3 : 0;
  if (d.look) {
    const wp3 = p.head.getWorldPosition(new THREE.Vector3()), yaw = p.root.rotation.y;
    const dx = d.look.x - wp3.x, dy = d.look.y - (wp3.y + 0.16), dz = d.look.z - wp3.z, dist = Math.hypot(dx, dz);
    let a = Math.atan2(dx, dz) - yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    if (Math.abs(a) < 1.9) { wy = Math.max(-1.05, Math.min(1.05, a)); wp = Math.max(-0.5, Math.min(0.55, -Math.atan2(dy, dist))); }
  } else if (d.lead && Math.abs(d.lead) > 0.08) {
    wy = Math.max(-0.75, Math.min(0.75, d.lead));                                 // he looks where he is turning before he gets there
  } else if (!d.still && p.moving < 0.1) {
    wy = Math.sin(p.t * 0.23 + p.spec.seed) * 0.5 * (Math.sin(p.t * 0.071) * 0.5 + 0.5);
    wp += Math.sin(p.t * 0.17) * 0.06;
  }
  p.headYaw = damp(p.headYaw, wy, d.lead && Math.abs(d.lead) > 0.08 ? 10 : 5, dt); p.headPitch = damp(p.headPitch, wp, 5, dt);
  p.head.rotation.set(p.headPitch + headX - p.torso.rotation.x * 0.7, p.headYaw, -p.body.rotation.z * 0.8);

  // eyes
  p.nextBlink -= dt;
  if (p.nextBlink <= 0) { p.blink = 0.13; p.nextBlink = 2.2 + (Math.sin(p.t * 3.1) * 0.5 + 0.5) * 3.5; }
  p.blink = Math.max(0, p.blink - dt);
  p.eyes.scale.y = p.blink > 0 ? 0.12 : 1;
  return step;
}
