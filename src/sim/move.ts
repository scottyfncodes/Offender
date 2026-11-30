// How Norman moves: a quick start, a quicker stop, an unhurried top speed. Pure and deterministic.
//
// He walks the way he is facing. The stick says where he would like to go; he turns toward it, and
// how much he walks while turning depends on how far round he has to come: a small correction is
// taken in his stride, a corner slows him, and a turn right round is a pivot on the spot first. That
// is the difference between a person and a cursor: a cursor's velocity points wherever the stick
// does, a person's points wherever his feet do.
export const FEEL = {
  maxSpeed: 1.55,        // m/s: a stroll in slippers
  accel: 11,             // m/s²: full speed in about 0.14 s
  decel: 16,             // m/s²: stops in about 0.1 s
  turnRate: 11,          // rad/s: how fast he turns to face something he is about to use
  turnEase: 15,          // 1/s: how quickly he closes on the heading he wants (an eased turn, never a snap)
  turnMax: 13,           // rad/s: and never faster than this, so a turn right round takes about a quarter of a second
  radius: 0.21,          // m
} as const;

export interface Body { x: number; z: number; vx: number; vz: number; yaw: number; }
export interface Box { minX: number; maxX: number; minZ: number; maxZ: number; }
/** A gap in a wall that people walk through: the line it lies on, and where along that line it is open. */
export interface Portal { z: number; x0: number; x1: number; }

const angleDelta = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const smoothstep = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How much of his speed he keeps while still turning by `err` radians: all of it straight on, most at 45°, a little at 90°, none past 135°. */
export const stride = (err: number): number => smoothstep(-0.6, 0.85, Math.cos(err));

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

/**
 * Doorways take care of themselves. If he is heading for a gap and would clip its frame, the wish is
 * bent, gently and only near the gap, toward the nearest line that clears it. A thumb is not precise
 * and a person does not walk into a door frame; nothing changes if he is not heading through.
 */
export function steer(b: Pick<Body, 'x' | 'z'>, ix: number, iz: number, portals: readonly Portal[]): { x: number; z: number } {
  const len = Math.hypot(ix, iz);
  if (len < 0.05) return { x: ix, z: iz };
  for (const p of portals) {
    const dz = p.z - b.z, ad = Math.abs(dz);
    if (ad > 1.2 || ad < 0.02 || iz * dz <= 0) continue;                            // not near, or not heading across it
    if (Math.abs(iz) / len < 0.42) continue;                                        // walking along the wall, not at the gap
    const lo = p.x0 + FEEL.radius + 0.05, hi = p.x1 - FEEL.radius - 0.05;
    const cross = b.x + ix / iz * dz;                                               // where the wish meets the wall
    if (cross >= lo && cross <= hi) continue;                                       // already clear
    const aim = Math.max(lo, Math.min(hi, cross));
    if (Math.abs(aim - cross) > 0.5) continue;                                      // nowhere near the gap: leave him be
    let tx = aim - b.x, tz = dz; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
    const w = smoothstep(1.2, 0.45, ad);                                            // stronger the closer he is
    let ox = ix / len * (1 - w) + tx * w, oz = iz / len * (1 - w) + tz * w; const ol = Math.hypot(ox, oz) || 1;
    ox *= len / ol; oz *= len / ol;
    return { x: ox, z: oz };
  }
  return { x: ix, z: iz };
}

/** One step. `ix`, `iz` are the wanted direction in the world, length 0..1. */
export function step(b: Body, ix: number, iz: number, dt: number, boxes: readonly Box[]): Body {
  let len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; len = 1; }
  const wanting = len > 0.01;

  // turn first: eased toward the wish, quick for a big turn, never a snap
  let yaw = b.yaw;
  if (len > 0.05) {
    const d = angleDelta(yaw, Math.atan2(ix, iz)), s = Math.min(Math.abs(d) * (1 - Math.exp(-FEEL.turnEase * dt)), FEEL.turnMax * dt, Math.abs(d));
    yaw += Math.sign(d) * s;
  }

  // then walk the way he faces, at the speed the turn allows
  let vx: number, vz: number;
  const speed = Math.hypot(b.vx, b.vz);
  if (wanting) {
    const want = len * FEEL.maxSpeed * stride(angleDelta(yaw, Math.atan2(ix, iz)));
    const rate = (want > speed ? FEEL.accel : FEEL.decel) * dt;
    const s = want > speed ? Math.min(want, speed + rate) : Math.max(want, speed - rate);
    vx = Math.sin(yaw) * s; vz = Math.cos(yaw) * s;
  } else {
    const s = Math.max(0, speed - FEEL.decel * dt);
    vx = speed > 0 ? b.vx / speed * s : 0; vz = speed > 0 ? b.vz / speed * s : 0;
    if (s < 0.02) { vx = 0; vz = 0; }
  }

  // small sub-steps so he cannot pass through a thin thing at any frame rate
  let x = b.x, z = b.z;
  const dist = Math.hypot(vx, vz) * dt, n = Math.max(1, Math.ceil(dist / (FEEL.radius * 0.5)));
  for (let i = 0; i < n; i++) {
    const p = resolve(x + vx * dt / n, z + vz * dt / n, FEEL.radius, boxes);
    x = p.x; z = p.z;
  }
  // what he actually achieved is his velocity: sliding along a wall does not build up speed into it
  if (dt > 0) { const ax = (x - b.x) / dt, az = (z - b.z) / dt; if (Math.hypot(ax, az) < Math.hypot(vx, vz)) { vx = ax; vz = az; } }
  return { x, z, vx, vz, yaw };
}
