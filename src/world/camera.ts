// The camera stays with him.
//   behind  close behind, looking where he looks: wherever there is room (the corridor)
//   raised  above the door, looking in: only because the cell is too small to stand behind him
//   talk    over his shoulder, when he is speaking to someone
//   look    his own view out of the window
// Changes between them are eased, never cut, and the player never has to work it.
import * as THREE from 'three';
import { CELL, CORRIDOR } from '../content/layout';

export type Shot = 'behind' | 'raised' | 'talk' | 'look';
interface Pose { pos: THREE.Vector3; aim: THREE.Vector3; fov: number; }
export interface Subject { x: number; z: number; yaw: number; vx: number; vz: number; other?: { x: number; y: number; z: number } | null; }

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const BLEND = 1.05;                      // seconds for a change of shot

export class Director {
  readonly cam = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
  shot: Shot = 'raised';
  private cur: Pose = { pos: new THREE.Vector3(0.3, 4, 4), aim: new THREE.Vector3(0, 1, 0), fov: 45 };
  private from: Pose = { pos: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 45 };
  private t = 1;
  private side = 1; private sideWant = 1; private sideTime = 0;
  private started = false;

  /** 0..1 for each wall that has to step aside in the current shot. */
  cut(): number { return this.shot === 'raised' ? 1 : 0; }

  private want(shot: Shot, s: Subject, aspect: number): Pose {
    const tall = aspect < 1, k = clamp((1 - aspect) / 0.55, 0, 1);       // 0 landscape … 1 a tall phone
    if (shot === 'raised') {
      return { pos: new THREE.Vector3(0.28 + s.x * 0.22, 3.55 + k * 0.85, 3.85 + k * 0.3), aim: new THREE.Vector3(s.x * 0.55, 0.9, s.z * 0.5 - 0.3), fov: 37 + k * 10 };
    }
    if (shot === 'look') {
      return { pos: new THREE.Vector3(s.x * 0.3 - 0.02, 2.02, -0.95), aim: new THREE.Vector3(0.02, 1.98, -3.4), fov: 40 + k * 16 };   // on tiptoe, at the sill
    }
    if (shot === 'talk' && s.other) {
      const o = s.other, dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
      // Over his shoulder, and far enough round that his head sits at the edge of the frame and never in front of
      // the person he is talking to. Of the two shoulders, take the one that leaves the camera most room.
      const back = 0.9, off = tall ? 0.9 : 1.0, inCorr = s.z > CELL.z1;
      const at = (side: number) => {
        const p = new THREE.Vector3(s.x - ux * back + uz * off * side, 1.66, s.z - uz * back - ux * off * side), raw = p.clone();
        if (inCorr) { p.z = clamp(p.z, CORRIDOR.z0 + 0.25, CORRIDOR.z1 - 0.25); p.x = clamp(p.x, CORRIDOR.x0 + 0.3, CORRIDOR.x1 - 0.3); }
        return { p, lost: p.distanceTo(raw) };
      };
      const a = at(1), b = at(-1), pos = (a.lost <= b.lost ? a : b).p;
      return { pos, aim: new THREE.Vector3(o.x * 0.9 + s.x * 0.1, o.y - 0.08, o.z * 0.9 + s.z * 0.1), fov: tall ? 50 : 36 };
    }
    // behind: the corridor runs east-west, so the camera keeps to its length and swings round when he turns back
    const zc = (CORRIDOR.z0 + CORRIDOR.z1) / 2, back = tall ? 2.05 : 2.5;
    const pos = new THREE.Vector3(clamp(s.x - this.side * back, CORRIDOR.x0 + 0.35, CORRIDOR.x1 - 0.35), tall ? 1.8 : 1.7, clamp(s.z * 0.45 + zc * 0.55, CORRIDOR.z0 + 0.3, CORRIDOR.z1 - 0.3));
    return { pos, aim: new THREE.Vector3(s.x + this.side * 1.3, 1.22, s.z * 0.7 + zc * 0.3), fov: tall ? 62 : 44 };
  }

  set(shot: Shot): void {
    if (shot === this.shot) return;
    this.shot = shot; this.beginBlend();
  }
  private beginBlend(): void { this.from.pos.copy(this.cur.pos); this.from.aim.copy(this.cur.aim); this.from.fov = this.cur.fov; this.t = 0; }

  update(dt: number, s: Subject, aspect: number): void {
    // which way along the corridor is "ahead": follow him, but only after he has committed to it
    if (this.shot === 'behind') {
      if (Math.abs(s.vx) > 0.45) this.sideWant = Math.sign(s.vx);
      this.sideTime = this.sideWant !== this.side ? this.sideTime + dt : 0;
      if (this.sideTime > 0.55) { this.side = this.sideWant; this.sideTime = 0; this.beginBlend(); }
    } else { this.sideTime = 0; if (Math.abs(Math.sin(s.yaw)) > 0.5) this.sideWant = this.side = Math.sign(Math.sin(s.yaw)); }

    const w = this.want(this.shot, s, aspect);
    if (!this.started) { this.cur = { pos: w.pos.clone(), aim: w.aim.clone(), fov: w.fov }; this.started = true; this.t = 1; }
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / BLEND);
      const e = smoother(this.t);
      this.cur.pos.lerpVectors(this.from.pos, w.pos, e); this.cur.aim.lerpVectors(this.from.aim, w.aim, e); this.cur.fov = this.from.fov + (w.fov - this.from.fov) * e;
    } else {
      const a = 1 - Math.exp(-7 * dt);                                  // follows a fraction behind him, never rigidly
      this.cur.pos.lerp(w.pos, a); this.cur.aim.lerp(w.aim, a); this.cur.fov += (w.fov - this.cur.fov) * a;
    }
    this.cam.aspect = aspect; this.cam.fov = this.cur.fov; this.cam.position.copy(this.cur.pos); this.cam.lookAt(this.cur.aim); this.cam.updateProjectionMatrix();
  }
  /** Where "up on the stick" points, on the ground. */
  forward(): { x: number; z: number } { const d = this.cur.aim.clone().sub(this.cur.pos); const l = Math.hypot(d.x, d.z) || 1; return { x: d.x / l, z: d.z / l }; }
  snap(): void { this.started = false; }
}
