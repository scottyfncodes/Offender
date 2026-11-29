// How Norman moves: a quick start, a quicker stop, an unhurried top speed. Pure and deterministic.
export const FEEL = {
  maxSpeed: 1.55,        // m/s: a stroll in slippers
  accel: 11,             // m/s²: full speed in about 0.14 s
  decel: 16,             // m/s²: stops in about 0.1 s
  turnRate: 11,          // rad/s toward where he is heading
  radius: 0.21,          // m
} as const;

export interface Body { x: number; z: number; vx: number; vz: number; yaw: number; }
export interface Box { minX: number; maxX: number; minZ: number; maxZ: number; }

const angleDelta = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/** Push a circle out of every box it overlaps. A few passes settle corners. */
export function resolve(x: number, z: number, r: number, boxes: readonly Box[]): { x: number; z: number } {
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const b of boxes) {
      const cx = Math.max(b.minX, Math.min(x, b.maxX)), cz = Math.max(b.minZ, Math.min(z, b.maxZ));
      let dx = x - cx, dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-10) { const d = Math.sqrt(d2), push = r - d; x += dx / d * push; z += dz / d * push; }
      else {                                     // centre is inside the box: leave by the nearest face
        const l = x - b.minX, rr = b.maxX - x, n = z - b.minZ, f = b.maxZ - z, m = Math.min(l, rr, n, f);
        if (m === l) x = b.minX - r; else if (m === rr) x = b.maxX + r; else if (m === n) z = b.minZ - r; else z = b.maxZ + r;
      }
      moved = true;
    }
    if (!moved) break;
  }
  return { x, z };
}

/** One step. `ix`, `iz` are the wanted direction in the world, length 0..1. */
export function step(b: Body, ix: number, iz: number, dt: number, boxes: readonly Box[]): Body {
  const len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; }
  const tx = ix * FEEL.maxSpeed, tz = iz * FEEL.maxSpeed;
  let dvx = tx - b.vx, dvz = tz - b.vz;
  const dv = Math.hypot(dvx, dvz);
  const rate = (len > 0.01 ? FEEL.accel : FEEL.decel) * dt;
  if (dv > rate) { dvx *= rate / dv; dvz *= rate / dv; }
  let vx = b.vx + dvx, vz = b.vz + dvz;
  if (len <= 0.01 && Math.hypot(vx, vz) < 0.02) { vx = 0; vz = 0; }

  // small sub-steps so he cannot pass through a thin thing at any frame rate
  let x = b.x, z = b.z;
  const dist = Math.hypot(vx, vz) * dt, n = Math.max(1, Math.ceil(dist / (FEEL.radius * 0.5)));
  for (let i = 0; i < n; i++) {
    const p = resolve(x + vx * dt / n, z + vz * dt / n, FEEL.radius, boxes);
    x = p.x; z = p.z;
  }
  // what he actually achieved is his velocity: sliding along a wall does not build up speed into it
  if (dt > 0) { const ax = (x - b.x) / dt, az = (z - b.z) / dt; if (Math.hypot(ax, az) < Math.hypot(vx, vz)) { vx = ax; vz = az; } }

  let yaw = b.yaw;
  if (len > 0.05) { const want = Math.atan2(ix, iz), d = angleDelta(yaw, want), s = FEEL.turnRate * dt; yaw += Math.abs(d) < s ? d : Math.sign(d) * s; }
  return { x, z, vx, vz, yaw };
}
