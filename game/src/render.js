// Hand-written Canvas 2D renderer: sky, sun glare, faceted sea and islands, rings,
// aircraft and particles are all projected and painter-sorted here. No WebGL library
// or external asset is used, so the game is one self-contained set of static files.

import { COLOR, DESIGN_H, DESIGN_W, PAINTS, RINGS, SUN_DIR } from './config.js';
import { aircraftTriangles } from './aircraft.js';
import { aircraftBasis, clipTriangleNear, dot, makeCamera, norm, project, sub } from './math3d.js';
import { drawHUD } from './hud.js';

const HAZE = [214, 151, 116];          // warm haze for land and the horizon band
const SEA_HAZE = [26, 112, 120];       //Distance water fades towards teal, not sand.
const CACHE = new Map();
let lastStats = { drawn: 0, maxArea: 0, maxWorldArea: 0, maxDetailArea: 0 };

function colorKey(rgbArr, shade, fog, alpha, sea) {
  // Finer quantisation than the first pass: flat facets stay flat but the
  // sunset gradient no longer bands into a handful of hard colour steps.
  const s = Math.round(shade * 32);
  const f = Math.round(fog * 24);
  const a = Math.round(alpha * 8);
  return `${rgbArr[0] >> 2},${rgbArr[1] >> 2},${rgbArr[2] >> 2},${s},${f},${a},${sea ? 1 : 0}`;
}
function styled(rgbArr, shade, fog, alpha, sea) {
  const key = colorKey(rgbArr, shade, fog, alpha, sea);
  let value = CACHE.get(key);
  if (!value) {
    const haze = sea ? SEA_HAZE : HAZE;
    const r = Math.min(255, Math.round(rgbArr[0] * Math.min(shade, 1.3) * (1 - fog) + haze[0] * fog));
    const g = Math.min(255, Math.round(rgbArr[1] * Math.min(shade, 1.3) * (1 - fog) + haze[1] * fog));
    const b = Math.min(255, Math.round(rgbArr[2] * Math.min(shade, 1.3) * (1 - fog) + haze[2] * fog));
    value = `rgba(${r},${g},${b},${alpha})`;
    CACHE.set(key, value);
  }
  return value;
}

function drawSky(ctx, cam, w, h, horizon) {
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  grad.addColorStop(0, '#543856');
  grad.addColorStop(0.34, '#9B5460');
  grad.addColorStop(0.68, '#D88456');
  grad.addColorStop(1, '#F3C278');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, Math.max(0, horizon + 2));
  // Long, flat sunset clouds: original shapes, seeded from a fixed pattern.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#FBE0B4';
  for (let i = 0; i < 6; i += 1) {
    const y = horizon * (0.16 + i * 0.115);
    const x = w * (0.08 + (i % 3) * 0.27);
    const width = w * (0.20 + (i % 2) * 0.12);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + width * 0.4, y - 12 - i * 2, x + width, y + 3);
    ctx.quadraticCurveTo(x + width * 0.55, y + 9, x, y);
    ctx.fill();
  }
  ctx.restore();
}

function drawSea(ctx, cam, w, h, horizon, state) {
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, '#2C7E82');
  sea.addColorStop(0.13, '#176C76');
  sea.addColorStop(0.6, '#0D5261');
  sea.addColorStop(1, '#083C50');
  ctx.fillStyle = sea;
  ctx.fillRect(0, Math.max(0, horizon), w, h - Math.max(0, horizon) + 2);

  const sunPoint = project({
    x: cam.pos.x + SUN_DIR.x * 100000,
    y: cam.pos.y + SUN_DIR.y * 100000,
    z: cam.pos.z + SUN_DIR.z * 100000,
  }, cam);
  const sx = sunPoint.visible ? sunPoint.x : w * 0.3;
  const sy = sunPoint.visible ? Math.max(horizon + 2, sunPoint.y) : horizon + 4;
  // Sun disc above the horizon.
  if (sunPoint.visible && sunPoint.y < horizon + 30) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    const disc = ctx.createRadialGradient(sx, sunPoint.y, 1, sx, sunPoint.y, 58);
    disc.addColorStop(0, '#FFF2CE');
    disc.addColorStop(0.3, '#FFD59A');
    disc.addColorStop(1, 'rgba(255,190,130,0)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sx, sunPoint.y, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Glare: a wide amber column on the water under the sun, plus moving glints.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, Math.max(0, horizon), w, h - Math.max(0, horizon));
  ctx.clip();
  ctx.translate(sx, horizon + 3);
  ctx.scale(1, 0.28);
  const glare = ctx.createRadialGradient(0, 0, 4, 0, 0, 330);
  glare.addColorStop(0, 'rgba(255,224,165,0.78)');
  glare.addColorStop(0.35, 'rgba(255,182,120,0.30)');
  glare.addColorStop(1, 'rgba(255,150,100,0)');
  ctx.fillStyle = glare;
  ctx.beginPath();
  ctx.arc(0, 0, 330, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, Math.max(0, horizon), w, h - Math.max(0, horizon));
  ctx.clip();
  for (let i = 0; i < 26; i += 1) {
    const phase = (i * 97 + state.step * (0.35 + (i % 4) * 0.12)) % 900;
    const y = horizon + 8 + phase * 0.85;
    if (y > h) continue;
    const spread = (y - horizon) * 0.58 + 12;
    const jitter = Math.sin(i * 12.9898) * spread;
    const x = sx + jitter;
    const len = 8 + ((i * 37) % 40) * ((y - horizon) / h + 0.3);
    ctx.fillStyle = `rgba(255,211,159,${Math.max(0.05, 0.28 - (y - horizon) / (h * 3.2))})`;
    ctx.fillRect(x - len / 2, y, len, 1.4);
  }
  ctx.restore();
}

function ringTriangles(ring, flash) {
  const out = [];
  const dir = ring.dir ?? { x: 0, z: 1 };
  const right = { x: dir.z, y: 0, z: -dir.x };
  const n = 22;
  const R = ring.radius ?? 20;
  const thick = 2.1 + flash * 0.65;
  const at = (angle, radius) => ({
    x: ring.x + right.x * Math.cos(angle) * radius,
    y: ring.y + Math.sin(angle) * radius,
    z: ring.z + right.z * Math.cos(angle) * radius,
  });
  for (let i = 0; i < n; i += 1) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const p0 = at(a0, R - thick), p1 = at(a1, R - thick);
    const p2 = at(a1, R + thick), p3 = at(a0, R + thick);
    const bright = 1 + flash * 0.18;
    const col = i % 3 === 0 ? [255, 138, 100] : [255, 107, 74];
    out.push({ a: p0, b: p1, c: p2, color: col, shade: bright });
    out.push({ a: p0, b: p2, c: p3, color: col, shade: bright * 0.9 });
  }
  return out;
}

function ghostTriangles(state) {
  const out = [];
  // Staged stills need a clean sight line: the ghost used to form a cream wall
  // when its long quads crossed the chase camera. Live play keeps a thin trail.
  if (state.staged || !state.best?.ghosts) return out;
  const pts = state.best.ghosts;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i], b = pts[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l * 0.8, nz = dx / l * 0.8;
    out.push({
      a: { x: a.x + nx, y: a.y + 18, z: a.z + nz },
      b: { x: b.x + nx, y: b.y + 18, z: b.z + nz },
      c: { x: b.x - nx, y: b.y + 18, z: b.z - nz },
      color: [245, 230, 200], shade: 0.8, alpha: 0.16,
    });
    out.push({
      a: { x: a.x + nx, y: a.y + 18, z: a.z + nz },
      b: { x: b.x - nx, y: b.y + 18, z: b.z - nz },
      c: { x: a.x - nx, y: a.y + 18, z: a.z - nz },
      color: [245, 230, 200], shade: 0.8, alpha: 0.16,
    });
  }
  return out;
}

function effectsTriangles(state, cam) {
  const out = [];
  const { ringFlash, crashFlash } = state.effects;
  if (ringFlash > 0.02 && state.ringIndex > 0) {
    const ring = RINGS[Math.min(RINGS.length - 1, state.ringIndex - 1)];
    const basis = aircraftBasis(state.plane.heading, state.plane.pitch, state.plane.roll);
    for (let i = 0; i < 18; i += 1) {
      const ang = i * 2.399 + state.step * 0.06;
      const r = 10 + ((i * 13) % 26) * (1.5 - ringFlash);
      const p = {
        x: ring.x + Math.cos(ang) * r,
        y: ring.y + Math.sin(ang * 1.7) * r * 0.8,
        z: ring.z + Math.sin(ang) * r,
      };
      const s = 1.4 + (i % 3);
      out.push({
        a: p,
        b: { x: p.x + s, y: p.y + s, z: p.z },
        c: { x: p.x - s, y: p.y + s, z: p.z },
        color: i % 2 ? [255, 107, 74] : [245, 230, 200],
        shade: 1, alpha: ringFlash,
      });
    }
    void basis;
  }
  if (crashFlash > 0.08) {
    const p = state.plane.pos;
    for (let i = 0; i < 14; i += 1) {
      const ang = i * 1.77;
      const q = { x: p.x + Math.cos(ang) * 8, y: p.y + Math.sin(ang) * 6, z: p.z + Math.sin(ang) * 5 };
      out.push({
        a: q, b: { x: q.x + 3, y: q.y + 2, z: q.z }, c: { x: q.x - 3, y: q.y + 2, z: q.z },
        color: [255, 107, 74], shade: 1, alpha: crashFlash,
      });
    }
  }
  return out;
}

function drawTriangles(ctx, list, cam, w, h) {
  const visible = [];
  const frameArea = w * h;
  let maxArea = 0;
  let maxWorldArea = 0;
  let maxDetailArea = 0;
  for (let i = 0; i < list.length; i += 1) {
    const t = list[i];
    // The aeroplane is intentionally near the chase camera: leave it whole.
    // Everything else is cut at the near plane before it is projected, so a
    // wing of the ghost trail or a sea facet can never explode into a wall.
    const polygon = t.noClip ? [t.a, t.b, t.c] : clipTriangleNear(t.a, t.b, t.c, cam);
    if (polygon.length < 3) continue;
    const points = polygon.map((p) => project(p, cam));
    for (let j = 1; j < points.length - 1; j += 1) {
      const pa = points[0], pb = points[j], pc = points[j + 1];
      if (!pa.visible || !pb.visible || !pc.visible) continue;
      const area = Math.abs((pb.x - pa.x) * (pc.y - pa.y) - (pc.x - pa.x) * (pb.y - pa.y));
      if (area < 0.45) continue;
      // Final guard: sea/sky facets may be large, but no world detail may fill
      // a tenth of the frame even after near-plane clipping.
      if (area > frameArea * (t.sea ? 0.7 : 0.1)) continue;
      if ((pa.x < -300 && pb.x < -300 && pc.x < -300) || (pa.x > w + 300 && pb.x > w + 300 && pc.x > w + 300) ||
          (pa.y < -300 && pb.y < -300 && pc.y < -300) || (pa.y > h + 300 && pb.y > h + 300 && pc.y > h + 300)) continue;
      if (area > maxArea) maxArea = area;
      if (!t.noClip && area > maxWorldArea) maxWorldArea = area;
      if (!t.noClip && !t.sea && area > maxDetailArea) maxDetailArea = area;
      const depth = (pa.depth + pb.depth + pc.depth) / 3;
      const fog = Math.max(0, Math.min(t.sea ? 0.62 : 0.78, (depth - 260) / 1850));
      visible.push({ pa, pb, pc, depth, fog, t });
    }
  }
  visible.sort((a, b) => b.depth - a.depth);
  for (const item of visible) {
    const { pa, pb, pc, depth, fog, t } = item;
    ctx.fillStyle = styled(t.color, t.shade ?? 1, fog, t.alpha ?? 1, Boolean(t.sea));
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.lineTo(pc.x, pc.y);
    ctx.closePath();
    ctx.fill();
    if (depth < 45 && t.color[0] > 200) {
      ctx.strokeStyle = 'rgba(255,240,208,0.12)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }
  lastStats = { drawn: visible.length, maxArea, maxWorldArea, maxDetailArea, frameArea };
}

function drawContrail(ctx, state, cam) {
  if (state.cameraMode === 'cockpit' || state.plane.speed < 40) return;
  const basis = aircraftBasis(state.plane.heading, state.plane.pitch, state.plane.roll);
  const p = state.plane.pos;
  ctx.save();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(245,230,200,0.28)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < 9; i += 1) {
      const back = 4 + i * 7;
      const spread = i * 0.42;
      const pt = {
        x: p.x - basis.f.x * back + basis.right.x * (side * (5.5 + spread)),
        y: p.y - basis.f.y * back + basis.up.y * 0.3,
        z: p.z - basis.f.z * back + basis.right.z * (side * (5.5 + spread)),
      };
      const s = project(pt, cam);
      if (!s.visible) continue;
      if (!started) { ctx.moveTo(s.x, s.y); started = true; } else ctx.lineTo(s.x, s.y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let w = 1280, h = 720;
  function resize(width, height) {
    w = width; h = height;
    canvas.width = width;
    canvas.height = height;
  }

  function draw(state, world, options = {}) {
    const cam = makeCamera(state.plane, state.camDir, state.cameraMode, w, h, state.camera);
    const far = project({
      x: cam.pos.x + cam.forward.x * 100000,
      y: cam.pos.y,
      z: cam.pos.z + cam.forward.z * 100000,
    }, cam);
    const horizon = Math.max(0, Math.min(h, far.visible ? far.y : h * 0.46));

    drawSky(ctx, cam, w, h, horizon);
    drawSea(ctx, cam, w, h, horizon, state);

    const list = world.triangles.slice();
    const ringIndex = state.ringIndex;
    if (ringIndex < world.rings.length) {
      list.push(...ringTriangles(world.rings[ringIndex], state.effects.ringFlash));
      // One quiet echo of the ring just passed keeps the course readable ahead.
      if (ringIndex > 0 && ringIndex < 8) list.push(...ringTriangles(world.rings[ringIndex - 1], 0));
    } else {
      list.push(...ringTriangles({ ...world.frame.aim, radius: 13, dir: world.frame.f }, 0.2));
    }
    list.push(...ghostTriangles(state));
    list.push(...effectsTriangles(state, cam));
    if (state.cameraMode !== 'cockpit') {
      const basis = aircraftBasis(state.plane.heading, state.plane.pitch, state.plane.roll);
      const planePaint = PAINTS.find((p) => p.id === state.paint) ?? PAINTS[0];
      for (const tri of aircraftTriangles(state.plane, basis, planePaint, state.step)) {
        tri.noClip = true; // the aeroplane is short of the near plane by design
        list.push(tri);
      }
    }
    drawTriangles(ctx, list, cam, w, h);
    drawContrail(ctx, state, cam);

    // Warm horizon haze ties sea, land and sky into one palette.
    const haze = ctx.createLinearGradient(0, horizon - 26, 0, horizon + 70);
    haze.addColorStop(0, 'rgba(246,192,130,0)');
    haze.addColorStop(0.38, 'rgba(246,192,130,0.20)');
    haze.addColorStop(1, 'rgba(246,192,130,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, Math.max(0, horizon - 26), w, 96);

    const uiScale = w / DESIGN_W;
    ctx.save();
    ctx.setTransform(uiScale, 0, 0, uiScale * (h / DESIGN_H) / uiScale, 0, 0);
    drawHUD(ctx, state, world, cam, {
      w: DESIGN_W, h: DESIGN_H, horizon: horizon / (h / DESIGN_H),
      input: options.input, mouseSteer: options.mouseSteer, muted: options.muted,
    });
    ctx.restore();
    return cam;
  }

  return {
    draw, resize,
    get size() { return { w, h }; },
    get stats() { return { ...lastStats }; },
  };
}
