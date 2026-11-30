import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Director } from '../src/world/camera';
import { step, Body } from '../src/sim/move';
import { solids, CORRIDOR } from '../src/content/layout';

/** Walks him along the corridor, turns him round, and watches the camera the whole way. */
function turnRound(aspect: number, back = (i: number) => i < 120 ? 1 : -1) {
  const d = new Director(), walls = solids({ time: 'morning' }), dt = 1 / 60;
  let b: Body = { x: -3, z: 3.0, vx: 0, vz: 0, yaw: Math.PI / 2 };
  d.set('behind'); d.update(dt, { ...b }, aspect); d.update(dt, { ...b }, aspect);
  let near = Infinity, offAxis = 0, down = 0, outside = 0, wasX = NaN, jerk = 0, wasYaw = NaN, spin = 0; const fwd = new THREE.Vector3();
  for (let i = 0; i < 60 * 7; i++) {
    const wish = back(i);
    b = step(b, wish, 0, dt, walls);
    d.update(dt, { ...b }, aspect);
    const cam = d.cam, head = new THREE.Vector3(b.x, 1.45, b.z), to = head.clone().sub(cam.position);
    near = Math.min(near, to.length());
    cam.getWorldDirection(fwd);
    offAxis = Math.max(offAxis, fwd.angleTo(to.clone().normalize()) * 180 / Math.PI); // how far off the middle of the frame his head gets
    down = Math.max(down, Math.asin(-fwd.y) * 180 / Math.PI);                         // how steeply it looks down
    if (cam.position.z < CORRIDOR.z0 || cam.position.z > CORRIDOR.z1) outside++;
    if (!Number.isNaN(wasX)) jerk = Math.max(jerk, Math.abs(cam.position.x - wasX) / dt);
    wasX = cam.position.x;
    const yaw = Math.atan2(fwd.x, fwd.z); if (!Number.isNaN(wasYaw)) { let dy = yaw - wasYaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; spin = Math.max(spin, Math.abs(dy) / dt * 180 / Math.PI); } wasYaw = yaw;
  }
  return { near, offAxis, down, outside, speed: jerk, spin };
}

describe('the corridor camera', () => {
  for (const [name, aspect] of [['phone', 390 / 664], ['desktop', 1024 / 640]] as const) {
    it(`swings round him, not through him, when he turns back (${name})`, () => {
      const r = turnRound(aspect);
      console.log(name, JSON.stringify(r, (_k, v) => typeof v === 'number' ? +v.toFixed(2) : v));
      expect(r.near).toBeGreaterThan(0.9);                                          // never inside his head
      expect(r.offAxis).toBeLessThan(24);                                           // he stays near the middle of the frame
      expect(r.down).toBeLessThan(25);                                              // never a dive to look at the floor
      expect(r.outside).toBe(0);                                                    // and never outside the corridor
      expect(r.spin).toBeLessThan(220);                                             // and it comes round at an unhurried pace, not a whip pan
    });
  }
  it('changes its mind smoothly if he does', () => {
    const r = turnRound(390 / 664, i => i < 120 ? 1 : i < 200 ? -1 : 1);             // back west, then east again mid-swing
    expect(r.near).toBeGreaterThan(0.9); expect(r.offAxis).toBeLessThan(24); expect(r.spin).toBeLessThan(220);
  });
  it('keeps where it was for a moment\'s step back', () => {
    const d = new Director(); let b: Body = { x: -3, z: 3.0, vx: 1.5, vz: 0, yaw: Math.PI / 2 };
    d.set('behind'); for (let i = 0; i < 120; i++) d.update(1 / 60, b, 0.6);
    const x0 = d.cam.position.x; b = { ...b, vx: -1.2 }; for (let i = 0; i < 25; i++) d.update(1 / 60, b, 0.6);   // under half a second walking back
    expect(d.cam.position.x).toBeCloseTo(x0, 1);
  });
});
