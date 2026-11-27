// Three hand-built aeroplanes (nimble prop, balanced jet, heavy lifter) in local
// coordinates: +Z is the nose, +Y is up, +X is the right wing. The same meshes
// are drawn from chase and cockpit views and carry the hangar's paint choice.

import { PLANES } from './config.js';
import { add, localToWorld, mul } from './math3d.js';

const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

function shadeNormal(a, b, c) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
  const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  return 0.72 + 0.28 * Math.min(1, Math.abs(ny / l) * 0.85 + Math.abs(nz / l) * 0.18 + 0.22);
}

function tri(list, a, b, c, color, shade) {
  list.push({ a, b, c, color, shade: shade ?? shadeNormal(a, b, c) });
}
function quad(list, a, b, c, d, color, shade) {
  tri(list, a, b, c, color, shade);
  tri(list, a, c, d, color, shade);
}

function tube(list, rings, color, sides = 8) {
  for (let i = 0; i < rings.length - 1; i += 1) {
    const r0 = rings[i], r1 = rings[i + 1];
    for (let s = 0; s < sides; s += 1) {
      const a0 = (s / sides) * Math.PI * 2, a1 = ((s + 1) / sides) * Math.PI * 2;
      const p = (r, a) => ({ x: (r.x ?? 0) + Math.cos(a) * r.r, y: Math.sin(a) * r.r * 0.82 + r.y, z: r.z });
      quad(list, p(r0, a0), p(r0, a1), p(r1, a1), p(r1, a0), s % 3 === 0 ? color.shade : color.body);
    }
  }
}

function propMesh(body, accent) {
  const m = [];
  const B = rgb(body), A = rgb(accent), G = rgb('#173E4B'), W = rgb('#FFF7E6');
  const color = { body: B, shade: [B[0] * 0.84, B[1] * 0.84, B[2] * 0.84] };
  tube(m, [
    { z: -7.4, r: 0.45, y: 0.6 }, { z: -5.6, r: 0.85, y: 0.55 },
    { z: -2.2, r: 1.5, y: 0.25 }, { z: 2.6, r: 1.55, y: 0.15 },
    { z: 5.4, r: 1.75, y: 0.1 }, { z: 7.1, r: 0.55, y: 0 },
  ], color, 10);
  // Wings: cream upper surfaces, coral tips and a narrow racing stripe.
  for (const side of [-1, 1]) {
    quad(m,
      { x: side * 1.1, y: 0.35, z: -1.5 }, { x: side * 6.6, y: 0.65, z: -1.2 },
      { x: side * 6.6, y: 0.65, z: 1.35 }, { x: side * 1.1, y: 0.35, z: 1.6 }, B, 1);
    quad(m,
      { x: side * 1.1, y: 0.32, z: -1.5 }, { x: side * 6.6, y: 0.62, z: -1.2 },
      { x: side * 6.6, y: 0.42, z: -1.8 }, { x: side * 1.1, y: 0.12, z: -2.1 }, color.shade, 0.84);
    quad(m,
      { x: side * 5.5, y: 0.62, z: -1.25 }, { x: side * 6.6, y: 0.65, z: -1.2 },
      { x: side * 6.6, y: 0.65, z: 1.35 }, { x: side * 5.5, y: 0.62, z: 1.3 }, A, 1);
    quad(m,
      { x: side * 1.8, y: 0.5, z: 0.1 }, { x: side * 5.2, y: 0.6, z: 0.1 },
      { x: side * 5.2, y: 0.6, z: 0.42 }, { x: side * 1.8, y: 0.5, z: 0.42 }, A, 1);
  }
  // Canopy: dark teal glass with a bright frame.
  quad(m, { x: -1.15, y: 1.1, z: 0.5 }, { x: 0, y: 2.15, z: 1.0 }, { x: 0, y: 2.15, z: 3.5 }, { x: -1.15, y: 1.1, z: 4.0 }, G, 0.7);
  quad(m, { x: 0, y: 2.15, z: 1.0 }, { x: 1.15, y: 1.1, z: 0.5 }, { x: 1.15, y: 1.1, z: 4.0 }, { x: 0, y: 2.15, z: 3.5 }, G, 0.7);
  quad(m, { x: -1.15, y: 1.1, z: 4.0 }, { x: 0, y: 2.15, z: 3.5 }, { x: 0, y: 2.15, z: 3.8 }, { x: -1.15, y: 1.1, z: 4.3 }, W, 0.9);
  quad(m, { x: 0, y: 2.15, z: 3.5 }, { x: 1.15, y: 1.1, z: 4.0 }, { x: 1.15, y: 1.1, z: 4.3 }, { x: 0, y: 2.15, z: 3.8 }, W, 0.9);
  // Tailplane and fin.
  for (const side of [-1, 1]) {
    quad(m, { x: side * 0.5, y: 0.7, z: -6.4 }, { x: side * 3.1, y: 0.85, z: -6.7 },
      { x: side * 3.1, y: 0.85, z: -5.0 }, { x: side * 0.5, y: 0.7, z: -4.9 }, B, 0.96);
  }
  tri(m, { x: 0, y: 0.9, z: -7.1 }, { x: 0, y: 3.3, z: -6.5 }, { x: 0, y: 0.9, z: -4.8 }, B, 0.9);
  tri(m, { x: 0, y: 3.3, z: -6.5 }, { x: 0, y: 0.9, z: -4.8 }, { x: 0, y: 2.4, z: -5.5 }, A, 1);
  quad(m, { x: -1.7, y: 0, z: 5.35 }, { x: 1.7, y: 0, z: 5.35 }, { x: 1.7, y: 0.3, z: 6.25 }, { x: -1.7, y: 0.3, z: 6.25 }, A, 1);
  // Small cream spinner cap: reads as the hub of the moving prop disc from behind.
  quad(m, { x: -0.62, y: -0.42, z: 7.05 }, { x: 0.62, y: -0.42, z: 7.05 },
    { x: 0.62, y: 0.58, z: 7.05 }, { x: -0.62, y: 0.58, z: 7.05 }, W, 0.92);
  return m;
}

function jetMesh(body, accent) {
  const m = [];
  const B = rgb(body), A = rgb(accent), D = [B[0] * 0.8, B[1] * 0.8, B[2] * 0.8];
  const G = rgb('#123F4D');
  tube(m, [
    { z: -7.8, r: 0.5, y: 0.45 }, { z: -5, r: 1.35, y: 0.3 },
    { z: 1, r: 1.7, y: 0.1 }, { z: 5.3, r: 1.1, y: 0 }, { z: 8.2, r: 0.2, y: -0.2 },
  ], { body: B, shade: D }, 10);
  for (const side of [-1, 1]) {
    quad(m, { x: side * 1.1, y: 0.25, z: -2.4 }, { x: side * 7.1, y: -0.1, z: -5.0 },
      { x: side * 7.1, y: -0.1, z: -3.4 }, { x: side * 1.1, y: 0.25, z: 1.3 }, B, 0.98);
    quad(m, { x: side * 6.2, y: -0.1, z: -4.5 }, { x: side * 7.1, y: -0.1, z: -5.0 },
      { x: side * 7.1, y: -0.1, z: -3.4 }, { x: side * 6.2, y: -0.1, z: -3.8 }, A, 1);
    quad(m, { x: side * 1.0, y: 0.8, z: -6.6 }, { x: side * 3.3, y: 2.9, z: -6.5 },
      { x: side * 3.3, y: 2.9, z: -5.3 }, { x: side * 1.0, y: 0.8, z: -5.2 }, B, 0.92);
    tri(m, { x: side * 1.3, y: 1.15, z: -7.5 }, { x: side * 1.3, y: 1.15, z: -5.6 }, { x: side * 2.2, y: 1.15, z: -5.9 }, D, 0.8);
  }
  quad(m, { x: -1.0, y: 1.2, z: 1.3 }, { x: 0, y: 2.2, z: 2.1 }, { x: 0, y: 2.2, z: 5.0 }, { x: -1.0, y: 1.2, z: 5.2 }, G, 0.72);
  quad(m, { x: 0, y: 2.2, z: 2.1 }, { x: 1.0, y: 1.2, z: 1.3 }, { x: 1.0, y: 1.2, z: 5.2 }, { x: 0, y: 2.2, z: 5.0 }, G, 0.72);
  return m;
}

function lifterMesh(body, accent) {
  const m = [];
  const B = rgb(body), A = rgb(accent), D = [B[0] * 0.82, B[1] * 0.82, B[2] * 0.82];
  const G = rgb('#1B4651');
  tube(m, [
    { z: -8.2, r: 1.0, y: 0 }, { z: -5, r: 2.0, y: 0 },
    { z: 4, r: 2.1, y: 0 }, { z: 7, r: 1.2, y: 0 },
  ], { body: B, shade: D }, 8);
  for (const side of [-1, 1]) {
    quad(m, { x: side * 1.2, y: 2.1, z: -3.5 }, { x: side * 8.2, y: 2.5, z: -3.2 },
      { x: side * 8.2, y: 2.5, z: 1.7 }, { x: side * 1.2, y: 2.1, z: 2.0 }, B, 1);
    quad(m, { x: side * 6.8, y: 2.4, z: -3.3 }, { x: side * 8.2, y: 2.5, z: -3.2 },
      { x: side * 8.2, y: 2.5, z: 1.7 }, { x: side * 6.8, y: 2.4, z: 1.65 }, A, 1);
    // Two podded engines under the high wing.
    tube(m, [
      { z: -1.6, r: 1.0, y: 0.9, x: side * 4.2 }, { z: 2.8, r: 1.0, y: 0.9, x: side * 4.2 },
    ].map((r) => ({ ...r })), { body: D, shade: D }, 6);
    quad(m, { x: side * 1.0, y: 0.7, z: -7 }, { x: side * 4.0, y: 0.9, z: -6.8 },
      { x: side * 4.0, y: 0.9, z: -4.6 }, { x: side * 1.0, y: 0.7, z: -4.6 }, B, 0.95);
    tri(m, { x: side * 0.8, y: 1.0, z: -8 }, { x: side * 0.8, y: 4.0, z: -7 },
      { x: side * 0.8, y: 1.0, z: -5 }, B, 0.9);
  }
  quad(m, { x: -1.5, y: 1.0, z: 3.6 }, { x: 0, y: 3.1, z: 4.3 }, { x: 0, y: 3.1, z: 6.4 }, { x: -1.5, y: 1.0, z: 6.5 }, G, 0.7);
  quad(m, { x: 0, y: 3.1, z: 4.3 }, { x: 1.5, y: 1.0, z: 3.6 }, { x: 1.5, y: 1.0, z: 6.5 }, { x: 0, y: 3.1, z: 6.4 }, G, 0.7);
  return m;
}

const MESH_CACHE = new Map();
function meshFor(planeId, paint) {
  const key = `${planeId}:${paint.body}:${paint.accent}`;
  if (!MESH_CACHE.has(key)) {
    const make = planeId === 'garuda' ? jetMesh : planeId === 'gajah' ? lifterMesh : propMesh;
    MESH_CACHE.set(key, make(paint.body, paint.accent));
  }
  return MESH_CACHE.get(key);
}

/** World-space triangles for the visible aeroplane, including its turning propeller. */
export function aircraftTriangles(plane, basis, paint, step) {
  const spec = PLANES.find((p) => p.id === plane.planeId) ?? PLANES[0];
  const local = meshFor(spec.id, paint);
  const out = [];
  for (const t of local) {
    out.push({
      a: localToWorld(t.a, plane, basis),
      b: localToWorld(t.b, plane, basis),
      c: localToWorld(t.c, plane, basis),
      color: t.color,
      shade: t.shade,
    });
  }
  if (spec.id === 'laju') {
    // Two-blade prop disc, blurred at high throttle; drawn as moving solid blades.
    const spin = step * (0.45 + plane.throttle * 1.25);
    const A = rgb(paint.accent);
    for (let blade = 0; blade < 2; blade += 1) {
      const ang = spin + blade * Math.PI;
      const dx = Math.cos(ang) * 3.1, dy = Math.sin(ang) * 3.1;
      const sx = -Math.sin(ang) * 0.38, sy = Math.cos(ang) * 0.38;
      const pts = [
        { x: sx, y: sy, z: 7.4 }, { x: dx + sx * 0.5, y: dy + sy * 0.5, z: 7.5 },
        { x: dx - sx * 0.5, y: dy - sy * 0.5, z: 7.5 }, { x: -sx, y: -sy, z: 7.4 },
      ];
      quad(out, localToWorld(pts[0], plane, basis), localToWorld(pts[1], plane, basis),
        localToWorld(pts[2], plane, basis), localToWorld(pts[3], plane, basis), A, 0.82);
    }
  }
  if (plane.gearDown) {
    const D = rgb('#26333A');
    for (const side of [-1, 1]) {
      const p1 = localToWorld({ x: side * 2.6, y: 0.1, z: 0.2 }, plane, basis);
      const p2 = localToWorld({ x: side * 2.9, y: -2.4, z: 0.4 }, plane, basis);
      const p3 = localToWorld({ x: side * 2.9, y: -3.0, z: 0.9 }, plane, basis);
      quad(out, p1, p2, p3, p1, D, 0.75);
    }
  }
  return out;
}
