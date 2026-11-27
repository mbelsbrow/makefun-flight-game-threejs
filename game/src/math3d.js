// Minimal 3D math for the hand-written Canvas renderer: vectors, the aircraft's
// heading/pitch/roll basis, and a perspective camera with a deliberately low
// principal point so the aeroplane and the next ring share the same screen line.

export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
export const len = (a) => Math.hypot(a.x, a.y, a.z);
export function norm(a) {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const smooth = (current, target, rate, dt) => current + (target - current) * (1 - Math.exp(-rate * dt));

export function forwardFrom(h, p) {
  const cp = Math.cos(p);
  return { x: Math.sin(h) * cp, y: Math.sin(p), z: Math.cos(h) * cp };
}

/** Orthonormal right / up / forward axes of the aircraft, including bank. */
export function aircraftBasis(h, p, roll) {
  const f = forwardFrom(h, p);
  let right = norm(cross({ x: 0, y: 1, z: 0 }, f));
  let up = cross(f, right);
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  // Positive roll lowers the right wing, so a right bank turns to the right.
  const r2 = sub(mul(right, c), mul(up, s));
  const u2 = add(mul(up, c), mul(right, s));
  return { f, right: r2, up: u2 };
}

/**
 * Camera behind the aeroplane on the line to the next target. Staged shots can
 * ask for a longer boom and a lift; live play keeps the original 23 m chase.
 */
export function makeCamera(plane, camDir, mode, w, h, camera = null) {
  const dir = norm(camDir);
  const fov = mode === 'cockpit' ? 66 : 58;
  const focal = h / (2 * Math.tan((fov * Math.PI) / 360));
  if (mode === 'cockpit') {
    const basis = aircraftBasis(plane.heading, plane.pitch, plane.roll);
    const pos = add(plane.pos, add(mul(basis.f, 1.6), mul(basis.up, 0.75)));
    const forward = basis.f;
    const right = basis.right;
    const up = basis.up;
    return { pos, forward, right, up, focal, cx: w / 2, cy: h * 0.55, mode };
  }
  // Sitting on the sight line to the next ring keeps that ring centred; a small
  // lateral boom offset (~12 degrees) and a slight lift turn the chase into a
  // 3/4 rear view so the fuselage, tail fin and wings all read. It stays a chase
  // view: the rig is still behind the aircraft, looking along the target line.
  // Staged landing keeps side=0 so its carefully framed deck shot is untouched.
  const boom = camera?.distance ?? 23;
  const lift = camera?.lift ?? 1.6;
  const side = camera?.side ?? boom * 0.21;
  const base = add(sub(plane.pos, mul(dir, boom)), { x: 0, y: lift, z: 0 });
  const forward = camera?.look ? norm(sub(camera.look, base)) : dir;
  const right = norm(cross({ x: 0, y: 1, z: 0 }, forward));
  const pos = add(base, mul(right, side));
  const up = cross(forward, right);
  // cy=60% of the frame puts the aeroplane near 60% down; a target on the same
  // sight line lands on that same horizontal line whatever its distance.
  return { pos, forward, right, up, focal, cx: w / 2, cy: h * 0.60, mode };
}

export function project(point, cam) {
  const rel = sub(point, cam.pos);
  const depth = dot(rel, cam.forward);
  if (depth < 0.7) return { x: 0, y: 0, depth, visible: false };
  const sx = cam.cx + (dot(rel, cam.right) / depth) * cam.focal;
  const sy = cam.cy - (dot(rel, cam.up) / depth) * cam.focal;
  return { x: sx, y: sy, depth, visible: sx > -4000 && sx < 9000 && sy > -4000 && sy < 9000 };
}

/** Distance in metres in front of the camera at which world geometry is cut. */
export const NEAR_PLANE = 4;

/**
 * Sutherland–Hodgman clip of a world triangle against the camera's near plane.
 * Returns 0–4 world-space corners; the caller fans the polygon into triangles.
 * The aircraft is deliberately never passed through this: it sits close to the
 * chase camera on purpose and must stay whole.
 */
export function clipTriangleNear(a, b, c, cam, near = NEAR_PLANE) {
  const pts = [a, b, c].map((p) => ({ p, d: dot(sub(p, cam.pos), cam.forward) }));
  const out = [];
  for (let i = 0; i < 3; i += 1) {
    const cur = pts[i];
    const next = pts[(i + 1) % 3];
    const curIn = cur.d >= near;
    const nextIn = next.d >= near;
    if (curIn) out.push(cur.p);
    if (curIn !== nextIn) {
      const t = (near - cur.d) / (next.d - cur.d);
      out.push(add(cur.p, mul(sub(next.p, cur.p), t)));
    }
  }
  return out;
}

/** Transform an aircraft-local point to world space with the plane's axes. */
export function localToWorld(local, plane, basis) {
  return add(
    plane.pos,
    add(add(mul(basis.right, local.x), mul(basis.up, local.y)), mul(basis.f, local.z)),
  );
}
