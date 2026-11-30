// Light at three times of day. Home is warm; the building's own light is cool and flat.
import * as THREE from 'three';
import type { TimeOfDay } from '../core/state';
import { WINDOW } from '../content/layout';

interface Preset {
  sun: number; sunColor: string; sunX: number; sunY: number;
  hemi: number; hemiSky: string; hemiGround: string;
  lamp: number; fill: number; corridor: number; corridorColor: string; walt: number;
  exposure: number; sky: number; corridorGlow: number; waltGlow: number; back: string;
}
const PRESET: Record<TimeOfDay, Preset> = {
  // Postcard's morning: a high clean sun, a pale sky, the town awake
  morning: { sun: 4.6, sunColor: '#fff1d9', sunX: 0.1, sunY: -0.78, hemi: 1.15, hemiSky: '#dfeaee', hemiGround: '#c9b089', lamp: 1.0, fill: 1.6, corridor: 1.5, corridorColor: '#d6f0e2', walt: 0.3, exposure: 1.02, sky: 0.95, corridorGlow: 1.6, waltGlow: 0.5, back: '#26302d' },
  evening: { sun: 4.0, sunColor: '#ffad5e', sunX: 0.065, sunY: -0.414, hemi: 0.75, hemiSky: '#9db3c6', hemiGround: '#9a8468', lamp: 1.8, fill: 1.1, corridor: 1.9, corridorColor: '#cdeedd', walt: 1.3, exposure: 1.05, sky: 1.0, corridorGlow: 2.0, waltGlow: 2.0, back: '#231f22' },
  // Lights out: the moon, the night-lights in the corridor, and whatever he has switched on
  night: { sun: 1.5, sunColor: '#8ea8dc', sunX: 0.065, sunY: -0.6, hemi: 0.62, hemiSky: '#5a70a6', hemiGround: '#2f3142', lamp: 2.2, fill: 0, corridor: 0.42, corridorColor: '#9cc4cc', walt: 1.2, exposure: 1.15, sky: 0.9, corridorGlow: 0.45, waltGlow: 2.2, back: '#0b1114' },
};

export interface Lights {
  sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; lamp: THREE.PointLight; fill: THREE.PointLight;
  corridor: THREE.PointLight[]; walt: THREE.PointLight;
}

export function makeLights(scene: THREE.Scene, shadowSize: number): Lights {
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.castShadow = true; sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 26 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  const hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1);
  const pt = (reach: number, x: number, y: number, z: number) => { const p = new THREE.PointLight('#ffffff', 0, reach, 2); p.position.set(x, y, z); scene.add(p); return p; };
  const lamp = pt(3.0, 0.9, 1.02, -0.62);
  const fill = pt(4.5, 0.2, 1.4, 0.6);
  const corridor = [pt(8, -3.2, 2.55, 3.1), pt(8, 3.4, 2.55, 3.1)];
  const walt = pt(4.5, -0.9, 2.1, 6.3);
  scene.add(sun, sun.target, hemi);
  return { sun, hemi, lamp, fill, corridor, walt };
}

export interface LightTargets { sky: THREE.MeshBasicMaterial; lampGlow: THREE.MeshBasicMaterial; corridorGlow: THREE.MeshBasicMaterial; waltGlow: THREE.MeshBasicMaterial; endGlow: THREE.MeshBasicMaterial; }

export function applyLight(l: Lights, t: TimeOfDay, lampOn: boolean, renderer: THREE.WebGLRenderer, scene: THREE.Scene, g: LightTargets, skies: Record<TimeOfDay, THREE.Texture>): void {
  const p = PRESET[t];
  const win = new THREE.Vector3(0, (WINDOW.y0 + WINDOW.y1) / 2, WINDOW.z), dir = new THREE.Vector3(p.sunX, p.sunY, 1).normalize();
  l.sun.color.set(p.sunColor); l.sun.intensity = p.sun;
  l.sun.position.copy(win).addScaledVector(dir, -11); l.sun.target.position.copy(win).addScaledVector(dir, 3);
  l.sun.target.updateMatrixWorld(); l.sun.shadow.camera.updateProjectionMatrix();
  l.hemi.color.set(p.hemiSky); l.hemi.groundColor.set(p.hemiGround); l.hemi.intensity = p.hemi;
  l.lamp.color.set('#ffbe72'); l.lamp.intensity = lampOn ? p.lamp : 0;
  l.fill.color.set('#ffc98f'); l.fill.intensity = p.fill;
  // A light at nothing still costs every pixel its sums. Taken out, the picture is the same and cheaper.
  // (The shader for each count of lights is compiled up front; see Game.prewarm.)
  l.lamp.visible = l.lamp.intensity > 0; l.fill.visible = l.fill.intensity > 0;
  for (const c of l.corridor) { c.color.set(p.corridorColor); c.intensity = p.corridor; }
  l.walt.color.set('#ffc27a'); l.walt.intensity = p.walt;
  renderer.toneMappingExposure = p.exposure;
  scene.background = new THREE.Color(p.back);
  g.sky.map = skies[t]; g.sky.color.setScalar(p.sky); g.sky.needsUpdate = true;
  g.lampGlow.color.set(lampOn ? '#fff0c2' : '#6b6452').multiplyScalar(lampOn ? 3 : 1);
  g.corridorGlow.color.set('#e6fff4').multiplyScalar(p.corridorGlow);
  g.waltGlow.color.set('#fff0c2').multiplyScalar(p.waltGlow);
  g.endGlow.color.set('#ffd9a0').multiplyScalar(t === 'night' ? 1.4 : 0.9);
}
