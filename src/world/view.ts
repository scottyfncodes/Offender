// Shows a room. Reads the rules every frame, answers their events, decides nothing.
import * as THREE from 'three';
import { Builder, LIT, LIGHTS, RAYS, Hand } from './handmade';
import { buildStage, softTex, Stage, THEMES } from './stage';
import { makeNorman, makeGuard, makeDoyle, animate, gesture, Puppet } from './puppet';
import { Room, Ev, Guard } from '../sim/room';
import { cast, route, cellOf } from '../sim/grid';
import type { Wing } from '../content/rooms';

const SIZE = 0.82;                                       // people, next to the furniture
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpYaw = (a: number, b: number, t: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
interface Mark { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; t: number; dur: number; r0: number; r1: number; a: number; }
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; dur: number; s: number; }

/** A little shape used many times. */
function many(n: number, shape: (b: Builder) => void, scene: THREE.Object3D, glow = 0): THREE.InstancedMesh<THREE.BufferGeometry, Hand> {
  const holder = new THREE.Group(), b = new Builder([0, 0, 0], 0.004, 7, 1); shape(b); const src = [...b.build(holder).values()][0];
  const m = new THREE.InstancedMesh(src.geometry, src.material, n); m.material.glow.value = glow; m.castShadow = true; m.frustumCulled = false; m.count = n; scene.add(m); return m;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const put = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s: number, ry = 0, rx = 0, rz = 0) => m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(Math.max(s, 1e-4))));

export class RoomView {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(38, 1, 0.5, 80);
  private stage: Stage; norman: Puppet; guards: Puppet[] = [];
  private prev = { x: 0, z: 0, yaw: 0, g: [] as { x: number; z: number; yaw: number }[], b: [] as { x: number; z: number }[] };
  private marks: Mark[] = []; private bits: Bit[] = []; private bitMesh: THREE.InstancedMesh; private bitI = 0;
  private noodles: THREE.InstancedMesh; private gold: THREE.InstancedMesh; private bags: THREE.InstancedMesh; private keys: THREE.InstancedMesh; private marbles: THREE.InstancedMesh; private flying: THREE.InstancedMesh; private trail: THREE.InstancedMesh | null = null;
  private glows: THREE.InstancedMesh; private pop = new Map<number, number>(); private aim: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private pose = 0; private slot = new Map<number, number>(); private basket: THREE.Group; private dogs: { g: THREE.Group; head: THREE.Object3D }[] = []; private moon: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private lamp: THREE.PointLight; private key: THREE.Object3D;
  private focus = new THREE.Vector3(); private zoom = 1; private shake = 0; private punch = 0; private t = 0; private started = false; private doorY = 0; private lampK = 1; private heat = 0; private lockerJig = 0; private crawlY = 0;
  aiming = false; close: { x: number; z: number } | null = null;

  constructor(readonly room: Room, wing: Wing, seed: number, shadow: number) {
    const g = room.g, th = THEMES[wing]; this.scene.background = new THREE.Color('#0b0f16'); this.scene.fog = null;
    this.stage = buildStage(room, wing, seed); this.scene.add(this.stage.root);
    this.hemi = new THREE.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]); this.moon = new THREE.DirectionalLight(th.moon[0], th.moon[1]);
    this.moon.position.set(g.w / 2 - 7, 13, g.h / 2 + 3.2); this.moon.target.position.set(g.w / 2, 0, g.h / 2); this.moon.castShadow = true; this.moon.shadow.mapSize.set(shadow, shadow);
    Object.assign(this.moon.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 32 }); this.moon.shadow.bias = -0.0008; this.moon.shadow.normalBias = 0.03; this.moon.shadow.radius = 3;
    this.lamp = new THREE.PointLight('#ffd9a0', 2.4, 3.4, 1.6); this.scene.add(this.hemi, this.moon, this.moon.target, this.lamp);

    const dress = (p: Puppet) => { p.root.scale.setScalar(SIZE); p.root.rotation.order = 'YXZ'; this.scene.add(p.root); return p; };
    Builder.detail = 0.68;                                                             // from the balcony nobody counts the facets
    this.norman = dress(makeNorman()); this.norman.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as Hand).glow.value = 0.28; });
    room.guards.forEach((q, i) => { const p = dress(q.desk ? makeDoyle() : makeGuard(i + seed % 5)); p.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as Hand).glow && !(m.material as Hand).glow.value) (m.material as Hand).glow.value = 0.62; }); this.guards.push(p); });     // navy on night blue would be an unfair way to be caught
    Builder.detail = 1;
    const some = (k: string) => { let n = 0; room.items.forEach(i => { if (i.kind === k) this.slot.set(i.id, n++); }); return Math.max(1, n); };
    this.noodles = many(some('n'), b => { b.box(0.3, 0.2, 0.1, 'noodle', 0, 0, 0, { r: 0.03 }); b.box(0.31, 0.075, 0.105, 'noodleBand', 0, 0.01, 0, { r: 0.01 }); b.box(0.09, 0.05, 0.112, 'noodleRed', 0.06, 0.01, 0, { r: 0.01 }); for (const s of [-1, 1]) b.box(0.03, 0.21, 0.07, 'noodleRed', s * 0.15, 0, 0, { r: 0.01 }); }, this.scene, 0.55);
    this.gold = many(some('N'), b => { b.cyl(0.2, 0.15, 0.3, 'gold', 0, 0, 0, { seg: 18 }); b.cyl(0.21, 0.21, 0.04, 'noodleBand', 0, 0.15, 0, { seg: 18 }); b.box(0.36, 0.09, 0.2, 'noodleRed', 0, -0.02, 0.06, { r: 0.04 }); for (const s of [-1, 1]) b.limb([s * 0.03, 0.12, 0], [s * 0.09 + 0.06, 0.42, 0.05], 0.013, 'woodDark'); }, this.scene, 0.6);
    this.bags = many(some('m'), b => { b.ball(0.16, 'peg', 0, 0, 0, { scale: [1, 1.05, 1], seg: 14 }); b.cyl(0.1, 0.05, 0.08, 'peg', 0, 0.18, 0, { seg: 12 }); b.ball(0.06, 'marbleA', 0.06, 0.23, 0.02, { seg: 10 }); b.ball(0.055, 'marbleC', -0.05, 0.22, 0.03, { seg: 10 }); }, this.scene, 0.4);
    for (const q of [this.noodles, this.gold, this.bags]) q.castShadow = false;
    const keyShape = (b: Builder) => { b.add(new THREE.TorusGeometry(0.11, 0.028, 8, 18), 'keyGold', 0, 0.12, 0); b.limb([0, 0.02, 0], [0, -0.26, 0], 0.028, 'keyGold'); b.box(0.12, 0.05, 0.035, 'keyGold', 0.06, -0.18, 0, { r: 0.006 }); b.box(0.09, 0.05, 0.035, 'keyGold', 0.05, -0.27, 0, { r: 0.006 }); };
    this.keys = many(1, keyShape, this.scene, 0.9); this.key = new THREE.Group(); { const kb = new Builder([0, 0, 0], 0.003, 2, 1); keyShape(kb); for (const m of kb.build(this.key).values()) m.material.glow.value = 0.9; } this.key.visible = false; this.scene.add(this.key);
    this.marbles = many(90, b => b.ball(0.06, 'marbleA', 0, 0, 0, { seg: 9 }), this.scene, 0.35); this.flying = many(6, b => b.ball(0.07, 'marbleB', 0, 0, 0, { seg: 9 }), this.scene, 0.5); this.marbles.count = this.flying.count = 0;
    if (room.kit.routes) { this.trail = many(120, b => b.cyl(0.07, 0.07, 0.012, 'marbleB', 0, 0, 0, { seg: 10 }), this.scene, 0.5); this.trail.castShadow = false; this.trail.count = 0; }
    this.glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex(), color: '#ff9a3c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.42 }), Math.max(1, room.items.length)) as THREE.InstancedMesh; this.glows.frustumCulled = false; this.scene.add(this.glows);
    this.bitMesh = many(70, b => b.ball(0.05, 'crack', 0, 0, 0, { seg: 6 }), this.scene, 0.2); this.bitMesh.castShadow = false; for (let i = 0; i < 70; i++) { this.bits.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, t: 1, dur: 1, s: 0 }); this.bitMesh.setColorAt(i, new THREE.Color('#fff')); }
    const flat = (r0: number, r1: number, c: string) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; m.renderOrder = 2; this.scene.add(m); return m; };
    for (let i = 0; i < 10; i++) this.marks.push({ mesh: flat(0.94, 1, '#ffffff'), t: 1, dur: 1, r0: 0, r1: 1, a: 1 });
    this.aim = flat(0.3, 0.38, '#7fd0ff'); this.ring = flat(0.5, 0.57, '#ffe3a0');
    this.basket = new THREE.Group(); { const b = new Builder([0, 0, 0], 0.01, 3, 1); b.cyl(0.46, 0.38, 0.72, 'basket', 0, 0.36, 0, { seg: 18 }); for (const y of [0.1, 0.3, 0.5, 0.7]) b.add(new THREE.TorusGeometry(0.4 + y * 0.09, 0.03, 6, 20), 'basketDark', 0, y, 0, { rot: [Math.PI / 2, 0, 0] }); b.ball(0.3, 'sheetA', -0.08, 0.74, 0.05, { scale: [1, 0.5, 1], seg: 12 }); b.ball(0.24, 'sheetB', 0.16, 0.78, -0.06, { scale: [1, 0.5, 1], seg: 12 }); b.ball(0.16, 'sheetC', 0.02, 0.86, 0.12, { scale: [1.3, 0.4, 1], seg: 10 }); b.build(this.basket); } this.basket.visible = false; this.scene.add(this.basket);
    for (const d of room.dogs) this.dogs.push(this.dog(d.x, d.z));
    this.remember(); this.focus.set(room.me.x, 0, room.me.z);
  }
  private dog(x: number, z: number): { g: THREE.Group; head: THREE.Object3D } {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = 0.5; const b = new Builder([0, 0, 0], 0.012, 9, 2);
    b.box(1.0, 0.06, 0.78, 'blanket2', 0, 0.03, 0, { r: 0.03 }); b.ball(0.26, 'dogA', -0.1, 0.24, 0, { scale: [1.35, 0.82, 0.95], seg: 16 }); b.ball(0.15, 'dogB', -0.24, 0.32, 0.02, { scale: [1.2, 0.7, 1.2], seg: 12 }); for (const s of [-1, 1]) b.limb([0.12, 0.09, s * 0.14], [0.34, 0.08, s * 0.14], 0.055, 'dogC'); b.limb([-0.4, 0.2, 0], [-0.46, 0.1, 0.22], 0.035, 'dogB'); b.build(g);
    const head = new THREE.Group(); head.position.set(0.24, 0.26, 0); const h = new Builder([0, 0, 0], 0.008, 4, 2); h.ball(0.155, 'dogA', 0, 0, 0, { seg: 16 }); h.ball(0.085, 'dogC', 0.14, -0.04, 0, { scale: [1.2, 0.8, 1], seg: 12 }); h.ball(0.03, 'fuseDark', 0.23, -0.015, 0, { seg: 8 }); for (const s of [-1, 1]) { h.ball(0.075, 'dogB', -0.02, 0.05, s * 0.14, { scale: [0.8, 1.5, 0.5], rot: [s * 0.4, 0, 0], seg: 10 }); h.ball(0.016, 'eye', 0.125, 0.045, s * 0.06, { seg: 6 }); } h.build(head); g.add(head); this.scene.add(g); return { g, head };
  }
  /** Keep where everybody was, so the picture can sit between two steps of the rules. */
  remember(): void { const r = this.room, p = this.prev; p.x = r.me.x; p.z = r.me.z; p.yaw = r.me.yaw; p.g = r.guards.map(g => ({ x: g.x, z: g.z, yaw: g.yaw })); p.b = r.beams.map(b => ({ x: b.x, z: b.z })); }

  private mark(x: number, z: number, r0: number, r1: number, dur: number, colour: string, a = 0.6): void { let m = this.marks[0]; for (const k of this.marks) if (k.t / k.dur > m.t / m.dur) m = k; m.t = 0; m.dur = dur; m.r0 = r0; m.r1 = r1; m.a = a; m.mesh.position.set(x, 0.05, z); m.mesh.material.color.set(colour); m.mesh.visible = true; }
  burst(x: number, y: number, z: number, n: number, colour: string, power = 1.6, size = 1): void {
    const c = new THREE.Color(colour); for (let i = 0; i < n; i++) { const k = this.bitI = (this.bitI + 1) % this.bits.length, a = Math.random() * 6.283, v = power * (0.4 + Math.random() * 0.8); this.bits[k] = { x, y, z, vx: Math.cos(a) * v, vy: 1.4 + Math.random() * 2.2 * power * 0.6, vz: Math.sin(a) * v, t: 0, dur: 0.45 + Math.random() * 0.4, s: size * (0.6 + Math.random() * 0.8) }; this.bitMesh.setColorAt(k, c); } if (this.bitMesh.instanceColor) this.bitMesh.instanceColor.needsUpdate = true;
  }
  jolt(a: number): void { this.shake = Math.max(this.shake, a); }

  on(e: Ev): void {
    const me = this.room.me;
    switch (e.t) {
      case 'noise': this.mark(e.x, e.z, 0.2, Math.min(e.r, 9), 0.35 + e.r * 0.05, e.why === 'step' ? '#ffc37a' : e.why === 'dog' ? '#ff6a4a' : '#8fd6ff', e.why === 'step' ? 0.4 : 0.75); break;
      case 'step': if (e.run) this.burst(me.x, 0.05, me.z, 2, '#cfc7b4', 0.5, 0.6); break;
      case 'pick': this.pop.set(e.id, 0); this.burst(e.x, 0.45, e.z, e.kind === 'N' || e.kind === 'k' ? 14 : 5, e.kind === 'm' ? '#5ab4e8' : '#ffb347', e.kind === 'n' ? 1 : 1.9, 0.8); if (e.kind === 'N' || e.kind === 'k') this.mark(e.x, e.z, 0.1, 1.5, 0.5, '#ffd257'); break;
      case 'spotted': this.jolt(0.16); this.punch = 1; break;
      case 'camera': case 'beam': this.jolt(0.2); this.punch = 1; break;
      case 'dug': { const o = this.stage.soft.get(`${e.c},${e.r}`); if (o) o.visible = false; this.burst(e.c + 0.5, 0.5, e.r + 0.5, 22, '#d8c8a4', 2.2, 1.7); this.jolt(0.12); break; }
      case 'slip': this.jolt(0.1); { const g = this.room.guards[e.g]; this.burst(g.x, 0.2, g.z, 12, '#5ab4e8', 2.4, 1); } break;
      case 'land': this.burst(e.x, 0.1, e.z, 8, '#8fd6ff', 1.4, 0.8); break;
      case 'pinched': { const g = this.room.guards[e.g]; this.burst(g.x, 0.7, g.z, 12, '#ffcf4a', 1.4, 0.8); break; }
      case 'hide': this.lockerJig = 1; if (e.on && me.hidden) { this.burst(me.x, 0.3, me.z, 5, '#cfc7b4', 0.8, 0.7); } break;
      case 'hatch': this.burst(e.x, 0.1, e.z, 8, '#9aa4a4', 1, 0.8); break;
      case 'dark': this.jolt(0.06); if (e.on) this.burst(me.x, 0.8, me.z, 12, '#ffe27a', 2.2, 0.6); break;
      case 'open': this.jolt(0.2); break;
      case 'winch': this.jolt(0.15); break;
      case 'excuse': case 'caught': this.jolt(0.25); this.close = { x: (me.x + this.room.guards[e.g].x) / 2, z: (me.z + this.room.guards[e.g].z) / 2 }; if (e.t === 'excuse') setTimeout(() => { this.close = null; }, 1500); break;
      case 'bark': this.jolt(0.12); break;
      case 'out': this.burst(me.x, 0.6, me.z, 24, '#ffd257', 2.4, 1); break;
    }
  }

  private ray(i: number, x: number, z: number, yaw: number, half: number, range: number): void { const d = LIT.uRays.value.image.data as unknown as Float32Array; for (let k = 0; k < RAYS; k++) { const a = yaw - half + 2 * half * k / (RAYS - 1); d[i * RAYS + k] = cast(this.room.g, x, z, Math.sin(a), Math.cos(a), range); } }
  private torches(pos: (g: Guard, i: number) => { x: number; z: number; yaw: number }, a: number): void {
    const r = this.room; let n = 0; const calm = [1.0, 0.83, 0.46], wary = [1.0, 0.62, 0.12], angry = [1.0, 0.16, 0.08];
    const add = (x: number, z: number, yaw: number, half: number, range: number, k: number, c: number[], pool = false) => { if (n >= LIGHTS) return; LIT.uA.value[n].set(x, z, Math.sin(yaw), Math.cos(yaw)); LIT.uB.value[n].set(half, range, k, pool ? 1 : 0); LIT.uC.value[n].set(c[0], c[1], c[2]); if (!pool) this.ray(n, x, z, yaw, half, range); n++; };
    const tone = (v: number) => v < 0.02 ? calm : calm.map((q, i) => mix(q, wary[i], Math.min(1, v * 1.5)));
    r.guards.forEach((g, i) => { const v = r.viewOf(g); if (!v) return; const p = pos(g, i), pulse = 1 + 0.18 * Math.sin(this.t * 22); add(p.x, p.z, p.yaw, v.half, v.range, g.mode === 'chase' ? 1.15 * pulse : 0.95, g.mode === 'chase' ? angry : g.mode === 'look' || g.mode === 'search' ? wary : tone(g.notice)); });
    if (r.dark <= 0) for (const c of r.cams) add(c.x, c.z, c.yaw, 0.42, c.range, r.kit.camBlind ? 0.25 : 0.8, c.notice > 0.02 ? [1, mix(0.5, 0.2, c.notice), 0.2] : [0.32, 0.75, 1.0]);
    r.beams.forEach((b, i) => { const q = this.prev.b[i]; add(mix(q.x, b.x, a), mix(q.z, b.z, a), 0, 3.2, b.r, r.kit.camBlind ? 0.35 : 1.25, b.notice > 0.02 ? [1, mix(0.8, 0.2, b.notice), mix(0.5, 0.1, b.notice)] : [0.95, 0.97, 1.0], true); });
    LIT.uN.value = n; LIT.uRays.value.needsUpdate = true;
  }

  /** `a` is how far between the last step of the rules and the next this frame falls. */
  update(dt: number, a: number, aspect: number, sim: boolean, wish: number | null = null): void {
    const r = this.room, m = r.me, t = this.t += dt, g = r.g; const speedK = sim ? 1 : 0;
    const x = mix(this.prev.x, m.x, a), z = mix(this.prev.z, m.z, a), yaw = lerpYaw(this.prev.yaw, m.yaw, a), sp = Math.hypot(m.vx, m.vz) * speedK;
    LIT.uMe.value.set(x, z, 1);

    // Norman
    const n = this.norman, creep = m.running ? 0 : 1, dash = m.running ? 1 : 0; this.crawlY = damp(this.crawlY, m.crawl ? -1.6 : 0, 9, dt);
    n.root.position.set(x, this.crawlY, z); this.pose = damp(this.pose, r.state === 'caught' ? 1 : 0, 7, dt); n.root.rotation.y = lerpYaw(yaw, 0, this.pose); /* caught: he turns for the photograph */ n.root.visible = !m.hidden && !m.basket;
    let look: { x: number; y: number; z: number } | null = null, nd = 4; r.guards.forEach(q => { const d = Math.hypot(q.x - x, q.z - z); if (d < nd) { nd = d; look = { x: q.x, y: 1.1, z: q.z }; } });
    animate(n, dt, { speed: sp / SIZE, look: wish === null ? look : null, lead: wish === null ? 0 : lerpYaw(yaw, wish, 1) - yaw, creep, dash });          // moving, he looks where he is about to go; still, at whoever is near
    n.root.rotation.x = m.dig ? 0.25 + Math.sin(t * 26) * 0.12 : damp(n.root.rotation.x, 0, 10, dt); if (r.state === 'caught') { n.arms.rotation.x = -0.5; n.head.rotation.y = Math.sin(t * 1.5) * 0.2; }
    if (m.safe > 0 && r.state === 'on') n.root.visible = n.root.visible && Math.sin(t * 30) > -0.55;
    this.basket.visible = m.basket && !m.hidden; this.basket.position.set(x, 0, z); this.basket.rotation.y = Math.sin(t * 2) * 0.04; this.basket.scale.setScalar(damp(this.basket.scale.x, m.basket ? 1 : 0.6, 14, dt));
    this.lamp.position.set(x, 1.7, z + 0.5); this.lamp.intensity = m.hidden ? 0 : 2.4;
    if (m.hidden) { const o = this.stage.lockers.get(`${m.hidden[0]},${m.hidden[1]}`); if (o) { this.lockerJig = Math.max(0, this.lockerJig - dt * 2); o.rotation.z = Math.sin(t * 40) * 0.05 * this.lockerJig + Math.sin(t * 2.4) * 0.006; } }

    // the night shift
    const at = (q: Guard, i: number) => { const p = this.prev.g[i] ?? q; return { x: mix(p.x, q.x, a), z: mix(p.z, q.z, a), yaw: lerpYaw(p.yaw, q.yaw, a) }; };
    r.guards.forEach((q, i) => {
      const p = this.guards[i], c = at(q, i), pr = this.prev.g[i] ?? q, v = Math.hypot(q.x - pr.x, q.z - pr.z) * 60 * speedK, chase = q.mode === 'chase' ? 1 : 0;
      p.root.position.set(c.x, p.root.position.y, c.z); p.root.rotation.y = c.yaw; animate(p, dt, { speed: v / SIZE, look: q.notice > 0.3 || chase ? { x, y: 1.1, z } : null, dash: chase * 0.8, still: q.mode === 'desk' });
      const down = q.mode === 'down'; p.root.rotation.x = damp(p.root.rotation.x, down ? -1.5 : 0, down ? 13 : 7, dt); p.root.position.y = damp(p.root.position.y, down ? 0.16 : 0, 12, dt); if (down && p.legL && p.legR) { p.legL.rotation.x = -0.5 + Math.sin(t * 9) * 0.2; p.legR.rotation.x = -0.7 - Math.sin(t * 9) * 0.2; }
      if (q.mode === 'dazed') { p.head.rotation.z = Math.sin(t * 3) * 0.25; p.head.rotation.x = -0.1; } if (q.mode === 'desk') p.head.rotation.x = q.awake ? -0.05 : 0.5; if (p.key) { p.key.visible = q.key; p.key.rotation.z = Math.sin(t * 4 + i) * 0.2; }
    });
    this.torches(at, a);
    this.dogs.forEach((d, i) => { const k = r.dogs[i].awake; d.g.scale.y = 1 + Math.sin(t * 2.2 + i) * 0.03; d.head.position.y = damp(d.head.position.y, k > 0 ? 0.46 : 0.2, 10, dt); d.head.rotation.z = k > 2.5 ? Math.abs(Math.sin(t * 18)) * 0.5 : damp(d.head.rotation.z, k > 0 ? 0 : -0.25, 6, dt); if (k > 0) d.head.rotation.y = -Math.atan2(z - d.g.position.z, x - d.g.position.x) - d.g.rotation.y; });
    r.cams.forEach((c, i) => { this.stage.cams[i].rotation.y = c.yaw; });

    // things on the floor
    r.items.forEach((it, i) => {
      let s = 1, y = 0.42 + Math.sin(t * 2.6 + i * 0.8) * 0.05; const p = this.pop.get(it.id); if (p !== undefined) { const u = Math.min(1, p + dt * 3.6); this.pop.set(it.id, u); s = 1 - u * u; y += u * 1.3; }
      const px = p !== undefined ? mix(it.x, x, Math.min(1, p * 1.3)) : it.x, pz = p !== undefined ? mix(it.z, z, Math.min(1, p * 1.3)) : it.z, spin = t * 1.6 + i;
      const n = this.slot.get(it.id) ?? 0; if (it.kind === 'n') put(this.noodles, n, px, y, pz, s, Math.sin(spin) * 0.6, -0.35); else if (it.kind === 'N') put(this.gold, n, px, y + 0.05, pz, s * 1.1, spin * 0.7, 0.12); else if (it.kind === 'm') put(this.bags, n, px, y - 0.05, pz, s, Math.sin(spin) * 0.4); if (it.kind === 'k') put(this.keys, 0, px, y + 0.15, pz, s * 1.15, spin);
      put(this.glows as THREE.InstancedMesh, i, px, 0.03, pz, s * (it.kind === 'N' || it.kind === 'k' ? 2.1 : 1.05));
    });
    for (const [q, kind] of [[this.noodles, 'n'], [this.gold, 'N'], [this.bags, 'm']] as const) if (!r.items.some(i => i.kind === kind)) put(q, 0, 0, -9, 0, 0);
    if (!r.items.some(i => i.kind === 'k')) put(this.keys, 0, 0, -9, 0, 0); for (const q of [this.noodles, this.gold, this.bags, this.keys, this.glows]) q.instanceMatrix.needsUpdate = true;
    this.key.visible = m.key && r.def.need === 'key' && !m.hidden && r.state === 'on'; this.key.position.set(x, 1.62 + Math.sin(t * 3) * 0.04, z); this.key.rotation.y = t * 2; this.key.scale.setScalar(0.8);
    let k = 0; for (const p of r.puddles) for (let i = 0; i < 9 && k < 90; i++) { const q = i * 2.4 + p.x * 3, d = p.r * Math.sqrt((i + 0.5) / 9); put(this.marbles, k++, p.x + Math.cos(q) * d, 0.06, p.z + Math.sin(q) * d, 1); } this.marbles.count = k; this.marbles.instanceMatrix.needsUpdate = true;
    k = 0; for (const h of r.throws) for (let i = 0; i < 2; i++) { const u = Math.min(1, h.t / h.dur); put(this.flying, k++, mix(h.x0, h.x1, u) + i * 0.08, 0.8 * (1 - u) + Math.sin(u * Math.PI) * 1.1 + i * 0.05, mix(h.z0, h.z1, u), 1); } this.flying.count = k; this.flying.instanceMatrix.needsUpdate = true;
    if (this.trail) { k = 0; r.guards.forEach((q, i) => { if (q.mode !== 'patrol' || q.desk) return; let c = cellOf(q.x, q.z), left = 9; for (let w = 0; w < 2 && left > 0; w++) { const to = q.route[(q.wp + w) % q.route.length]; for (const s of route(g, c, [to[0], to[1]])) { if (left-- <= 0 || k >= 120) break; put(this.trail!, k++, s[0] + 0.5, 0.02, s[1] + 0.5, 0.5 + 0.06 * left + 0.12 * Math.sin(t * 6 - left + i)); } c = [to[0], to[1]]; } }); this.trail.count = k; this.trail.instanceMatrix.needsUpdate = true; }
    const reach = r.reach(); this.ring.visible = !!reach && reach.kind !== 'leave'; if (reach) { this.ring.position.set(reach.x, 0.06, reach.z); this.ring.scale.setScalar(1.15 + Math.sin(t * 6) * 0.06); this.ring.material.opacity = 0.75; }
    this.aim.visible = this.aiming && r.marbles > 0 && !m.hidden; if (this.aim.visible) { const p = r.aim(); this.aim.position.set(p.x, 0.06, p.z); this.aim.scale.setScalar(r.kit.spread / 0.4 * (1 + 0.05 * Math.sin(t * 10))); this.aim.material.opacity = 0.85; }
    for (const q of this.marks) { if (q.t >= q.dur) { q.mesh.visible = false; continue; } q.t += dt; const u = Math.min(1, q.t / q.dur), e = 1 - (1 - u) ** 2.4; q.mesh.scale.setScalar(mix(q.r0, q.r1, e)); q.mesh.material.opacity = q.a * (1 - u) ** 1.3; }
    this.bits.forEach((b, i) => { if (b.t < b.dur) { b.t += dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y = Math.max(0.03, b.y + b.vy * dt); b.z += b.vz * dt; put(this.bitMesh, i, b.x, b.y, b.z, b.s * (1 - b.t / b.dur)); } else put(this.bitMesh, i, 0, -9, 0, 0); }); this.bitMesh.instanceMatrix.needsUpdate = true;
    for (const s of this.stage.sheets) { const near = Math.max(0, 1 - Math.hypot(s.mesh.position.x - x, s.mesh.position.z - z)); s.mesh.rotation.x = Math.sin(t * 1.1 + s.phase) * 0.05 + near * Math.sin(t * 7) * 0.16 * Math.min(1, sp); }

    // the door, the lamps, the alarm
    const open = r.exitOpen; this.doorY = damp(this.doorY, open ? 1.08 : 0, 5, dt); this.stage.door.position.y = -this.doorY; const ec = open ? '#5dffa0' : '#ff5a3c'; this.stage.exitLamp.material.color.set(ec).multiplyScalar(1.4 + 0.3 * Math.sin(t * 5)); this.stage.exitGlow.material.color.set(ec).multiplyScalar(open ? 0.6 + 0.2 * Math.sin(t * 4) : 0.22); if (this.stage.winch && r.winch > 0) this.stage.winch.rotation.z += dt * 5;
    this.lampK = damp(this.lampK, r.dark > 0 ? 0.04 : 1, r.dark > 0 ? 14 : 5, dt); LIT.uLampK.value = this.lampK * 0.6 * (0.97 + 0.03 * Math.sin(t * 9) * Math.sin(t * 2.3));
    const heat = r.heat === 2 ? 1 : 0; this.heat = damp(this.heat, heat, 5, dt); const siren = Math.sin(t * 7) * 0.5 + 0.5; this.hemi.intensity = THEMES[r.def.wing].hemi[2] * (r.dark > 0 ? 0.62 : 1); this.hemi.color.set(THEMES[r.def.wing].hemi[0]).lerp(new THREE.Color('#ff4a3a'), this.heat * 0.42 * siren);

    // the camera: over the model, on his side of it, looking the way he is going
    const tan = Math.tan(this.cam.fov * Math.PI / 360), wide = aspect > 1, dist = Math.max(10.6 / (2 * tan), (wide ? 13 : 7.3) / (2 * tan * aspect)) ; const halfW = dist * tan * aspect;
    const fx = halfW * 2 > g.w + 1 ? g.w / 2 : Math.max(halfW - 0.9, Math.min(g.w - halfW + 0.9, x)), halfH = dist * tan * 1.12, room = wide ? 1.6 : 3.6, fz = Math.max(Math.min(halfH - (wide ? 1.6 : 2.4), g.h / 2), Math.min(Math.max(g.h - halfH + room, g.h / 2), z - (wide ? 1.3 : 1.9)));      // on a phone he stays clear of the thumbs
    const c = this.close, want = c ? P.set(c.x, 0.5, c.z) : P.set(fx, 0, fz); if (!this.started) { this.focus.copy(want); this.started = true; } this.focus.lerp(want, 1 - Math.exp(-(c ? 7 : 4.6) * dt));
    this.punch = Math.max(0, this.punch - dt * 2.4); this.zoom = damp(this.zoom, c ? 0.46 : r.slow > 0 ? 0.86 : 1, c ? 6 : 4, dt); const D = dist * this.zoom * (1 - 0.045 * Math.sin(this.punch * Math.PI)); this.shake = Math.max(0, this.shake - dt * 0.55); const sh = this.shake * this.shake * 6, tilt = mix(1.02, 0.78, Math.max(0, 1 - this.zoom) / 0.54);
    this.cam.aspect = aspect; this.cam.position.set(this.focus.x + Math.sin(t * 61) * sh, this.focus.y + Math.sin(tilt) * D + Math.sin(t * 53) * sh, this.focus.z + Math.cos(tilt) * D); this.cam.lookAt(this.focus.x, this.focus.y, this.focus.z); this.cam.updateProjectionMatrix();
  }
  project(x: number, y: number, z: number, w: number, h: number): { x: number; y: number } { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }; }
  /** The press photographer's flash: no torches, and light from the front. */
  bulb(on: boolean): void { LIT.uN.value = on ? 0 : LIT.uN.value; this.hemi.color.set(on ? '#ffffff' : THEMES[this.room.def.wing].hemi[0]); this.hemi.intensity = on ? 3 : THEMES[this.room.def.wing].hemi[2]; }
  nod(i: number): void { gesture(this.guards[i], 'nod'); }
  dispose(): void { this.stage.dispose(); this.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mt = m.material as THREE.MeshBasicMaterial; mt.dispose(); } }); this.moon.shadow.map?.dispose(); LIT.uN.value = 0; LIT.uLampBox.value.set(0, 0, 0, 0); LIT.uMe.value.set(0, 0, 0); }
}
