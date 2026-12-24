// The two places that are not a room to be crossed: cell 14, where every night starts, and the pond, where one ends.
import * as THREE from 'three';
import { Builder } from './handmade';
import { buildSet } from './set';
import { lightCell } from './light';
import { sky } from './sky';
import { makeNorman, makeWalt, makeDoyle, animate, gesture } from './puppet';
import { WALT } from '../content/layout';
import { softTex } from './stage';

export interface Place { scene: THREE.Scene; cam: THREE.PerspectiveCamera; update(dt: number, aspect: number): void; dispose(): void; }
const sweep = (scene: THREE.Scene) => scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export function cell14(shadow: number): Place {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(37, 1, 0.1, 60), pic = sky('night'), set = buildSet(pic); scene.add(set.root); lightCell(scene, set, shadow);
  for (const k of ['front', 'door', 'ceiling', 'corrCeil']) { const m = set.parts.get(k); if (m) m.material.fade.value = 0; } set.tubes.visible = false;
  const n = makeNorman(), w = makeWalt(); n.root.position.set(0.16, 0, 0.42); n.root.rotation.y = 0.25; w.root.position.set(WALT.x, -0.13, WALT.z); w.root.rotation.y = WALT.yaw; scene.add(n.root, w.root); let t = 0; gesture(n, 'sip');
  return { scene, cam, update(dt, aspect) {
    t += dt; animate(n, dt, { speed: 0 }); animate(w, dt, { speed: 0, still: true }); set.plant.rotation.z = Math.sin(t * 0.7) * 0.012;
    const k = Math.max(0, Math.min(1, (1 - aspect) / 0.55)), sway = Math.sin(t * 0.16) * 0.14; cam.aspect = aspect; cam.fov = 35 + k * 11;
    cam.position.set(0.15 + sway + (1 - k) * 0.35, 3.0 + k * 0.75, 3.65 + k * 0.55); cam.lookAt((1 - k) * 0.55, 0.98 - k * 0.55, -0.35); cam.updateProjectionMatrix();
  }, dispose() { sweep(scene); pic.dispose(); } };
}

export function pond(shadow: number): Place & { t: number } {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 80), pic = sky('morning'); scene.background = new THREE.Color('#f5e6c8');
  const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 19.5), new THREE.MeshBasicMaterial({ map: pic, toneMapped: false })); back.position.set(0, 4.9, -9); scene.add(back);
  const b = new Builder([0, 0, 0], 0.03, 5, 2), rnd = (i: number) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
  b.add(new THREE.CylinderGeometry(11, 11, 0.3, 48), 'grassA', 0, -0.17, -1); b.add(new THREE.CylinderGeometry(2.5, 2.5, 0.04, 40), 'dust', 0.6, 0.0, -2.3, { scale: [1.5, 1, 0.8] }); b.add(new THREE.CylinderGeometry(2.3, 2.3, 0.05, 40), 'water', 0.6, 0.012, -2.3, { scale: [1.5, 1, 0.78], still: true });
  b.box(1.7, 0.08, 0.5, 'crate', -0.35, 0.46, -0.1); for (const y of [0.68, 0.86]) b.box(1.7, 0.12, 0.06, 'crate', -0.35, y, 0.18, { rot: [0.12, 0, 0] }); for (const s of [-1, 1]) b.box(0.08, 0.48, 0.44, 'lampBody', -0.35 + s * 0.7, 0.23, -0.08);
  for (let i = 0; i < 90; i++) { const a = rnd(i) * 6.28, d = 3.6 + rnd(i + 200) * 4, x = 0.6 + Math.cos(a) * d * 1.1, z = -2.3 + Math.sin(a) * d * 0.8; if (z > -0.6 && Math.abs(x) < 3) continue; b.add(new THREE.ConeGeometry(0.06, 0.3 + rnd(i + 50) * 0.3, 4), i % 3 ? 'grassB' : 'grassC', x, 0.12, z, { rot: [0, a, 0.15] }); if (i % 6 === 0) { b.cyl(0.012, 0.012, 0.3, 'grassB', x + 0.2, 0.15, z, { seg: 5 }); b.ball(0.055, i % 4 ? 'noodleBand' : 'posterSun', x + 0.2, 0.32, z, { seg: 8 }); } }
  for (const [x, z, s] of [[-4.2, -4.4, 1.2], [4.9, -4.6, 1.4], [-5.8, -2.2, 1]]) { b.cyl(0.14 * s, 0.2 * s, 1.4 * s, 'woodDark', x, 0.7 * s, z); b.ball(0.85 * s, 'grassB', x, 2.0 * s, z, { scale: [1, 0.9, 1], seg: 18 }); b.ball(0.6 * s, 'grassA', x + 0.45 * s, 2.35 * s, z + 0.2, { seg: 16 }); b.ball(0.55 * s, 'grassC', x - 0.45 * s, 2.3 * s, z + 0.3, { seg: 14 }); }
  for (const m of b.build(scene).values()) m.receiveShadow = true;
  const ducks = [0, 1, 2, 3].map(i => { const g = new THREE.Group(), d = new Builder([0, 0, 0], 0.01, i, 2), body = i === 3 ? 'gold' : i % 2 ? 'dogA' : 'white'; const s = i === 3 ? 0.6 : 1; d.ball(0.2, body, 0, 0.08, 0, { scale: [0.85, 0.7, 1.3], seg: 14 }); d.ball(0.1, i % 2 && i < 3 ? 'grassB' : body, 0, 0.29, 0.2, { seg: 12 }); d.limb([0, 0.14, 0.17], [0, 0.26, 0.19], 0.05, i % 2 && i < 3 ? 'grassB' : body); d.box(0.08, 0.025, 0.1, 'noodle', 0, 0.28, 0.32, { r: 0.01 }); for (const q of [-1, 1]) d.ball(0.014, 'eye', q * 0.075, 0.32, 0.26, { seg: 6 }); d.ball(0.07, body, 0, 0.16, -0.27, { scale: [0.8, 0.7, 1.2], rot: [0.6, 0, 0], seg: 8 }); d.build(g); g.scale.setScalar(s); scene.add(g); return g; });
  const n = makeNorman(), o = makeDoyle(); n.root.position.set(-0.62, -0.2, -0.1); n.root.rotation.y = Math.PI * 0.92; if (n.legL && n.legR) { n.legL.position.y = n.legR.position.y = 0.76; } o.root.position.set(5, 0, 0.5); scene.add(n.root, o.root);
  const sun = new THREE.DirectionalLight('#ffe2b0', 3.6); sun.position.set(-6, 8, 5); sun.target.position.set(0, 0, -1.5); sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 }); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0006; scene.add(sun, sun.target, new THREE.HemisphereLight('#e8f2ff', '#a8a070', 1.5));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: softTex(), color: '#ffdf9a', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.set(-2.2, 4.4, -8.6); scene.add(glow);
  const p = { scene, cam, t: 0, update(dt: number, aspect: number) {
    const t = p.t += dt, arrive = ease((t - 6.5) / 3), k = Math.max(0, Math.min(1, (1 - aspect) / 0.55));
    ducks.forEach((d, i) => { const a = t * (0.22 + i * 0.03) + i * 1.5, r = 0.9 + i * 0.3; d.position.set(0.6 + Math.cos(a) * r * 1.5, 0.03 + Math.sin(t * 2 + i) * 0.012, -2.3 + Math.sin(a) * r * 0.72); d.rotation.y = -a; });
    animate(n, dt, { speed: 0, still: true, look: t > 9 ? { x: 0.7, y: 1.5, z: 0.1 } : { x: ducks[0].position.x, y: 0.4, z: ducks[0].position.z } }); if (n.legL && n.legR) { n.legL.rotation.x = n.legR.rotation.x = -1.35; } if (t > 2.4 && t - dt <= 2.4) gesture(n, 'sip');
    const ox = 4.6 - 3.95 * arrive; o.root.position.x = ox; o.root.rotation.y = arrive < 1 ? -Math.PI / 2 : o.root.rotation.y + (Math.PI * 1.1 - Math.PI * 2 - o.root.rotation.y) * Math.min(1, dt * 3); animate(o, dt, { speed: arrive > 0 && arrive < 1 ? 1.3 : 0, still: true, look: arrive >= 1 && t < 12 ? { x: -0.62, y: 1.2, z: 0 } : null });
    const u = ease(t / 9); cam.aspect = aspect; cam.fov = 36 + k * 16; cam.position.set(0.9 - u * 0.9, 1.75 + (1 - u) * 0.9, 5.0 + k * 0.7 - u * 0.5); cam.lookAt(0.05, 1.12 + (1 - u) * 0.3, -1.4); cam.updateProjectionMatrix();
  }, dispose() { sweep(scene); pic.dispose(); } };
  return p;
}
