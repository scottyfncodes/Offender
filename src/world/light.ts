// The lamps of cell 14, at night: the moon, the corridor's night-lights, and the good lamp on the desk.
import * as THREE from 'three';
import { WINDOW } from '../content/layout';
import type { CellSet } from './set';

export function lightCell(scene: THREE.Scene, s: CellSet, shadow: number): void {
  const win = new THREE.Vector3(0, (WINDOW.y0 + WINDOW.y1) / 2, WINDOW.z), dir = new THREE.Vector3(0.065, -0.6, 1).normalize();
  const moon = new THREE.DirectionalLight('#8ea8dc', 2.2); moon.position.copy(win).addScaledVector(dir, -11); moon.target.position.copy(win).addScaledVector(dir, 3);
  moon.castShadow = true; moon.shadow.mapSize.set(shadow, shadow); Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 26 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
  const pt = (c: string, v: number, reach: number, x: number, y: number, z: number) => { const p = new THREE.PointLight(c, v, reach, 2); p.position.set(x, y, z); scene.add(p); };
  pt('#ffbe72', 2.6, 3.4, 0.9, 1.05, -0.62); pt('#ffb469', 1.7, 4.6, 0.3, 1.9, 0.5); pt('#9cc4cc', 0.7, 8, 0.4, 2.55, 3.1); pt('#ffc27a', 1.2, 4.5, -0.9, 2.1, 6.3);
  scene.add(moon, moon.target, new THREE.HemisphereLight('#6a7fb4', '#3c3848', 0.75)); scene.background = new THREE.Color('#0b1114');
  s.lampGlow.material.color.set('#fff0c2').multiplyScalar(3); s.corridorGlow.color.set('#e6fff4').multiplyScalar(0.45); s.waltGlow.color.set('#fff0c2').multiplyScalar(2.2); s.endGlow.color.set('#ffd9a0').multiplyScalar(1.4); s.sky.material.color.setScalar(0.9);
}
