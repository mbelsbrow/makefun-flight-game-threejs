// The Nusantara archipelago is generated from a seed: faceted water, sand-fringed green
// islands, palms, a coastal town, a lighthouse, a volcanic silhouette and an aircraft
// carrier. Everything is original geometry, built here as triangles and shaded flat.

import { CARRIER, ISLANDS, RINGS, START, SUN_DIR, VOLCANO, ringDirection } from './config.js';
import { makeRng, range } from './rng.js';

const rgb = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const C = {
  seaA: rgb('#0E6670'), seaB: rgb('#12535F'), seaC: rgb('#1B7C82'),
  sand: rgb('#E8D5A8'), sandShade: rgb('#C9B587'),
  grass: rgb('#3E7A54'), grass2: rgb('#4C8C5F'), grassDark: rgb('#2C5F43'),
  rock: rgb('#5C6653'), trunk: rgb('#8B7355'), palm: rgb('#357A50'), palm2: rgb('#4F9460'),
  town: rgb('#EADDBE'), townRoof: rgb('#CD8A69'),
  volcano: rgb('#334052'), volcano2: rgb('#3E4A5C'), lava: rgb('#FF6B4A'),
  hull: rgb('#172B35'), deck: rgb('#2B3A45'), deckEdge: rgb('#3E5863'),
  white: rgb('#F5E6C8'), teal: rgb('#2EC4B6'),
};

function faceShade(a, b, c) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
  const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  const sun = Math.abs(nx * SUN_DIR.x + ny * SUN_DIR.y + nz * SUN_DIR.z);
  return 0.66 + 0.34 * sun;
}

function tri(list, a, b, c, color, opts = {}) {
  const shade = opts.shade ?? faceShade(a, b, c);
  list.push({ a, b, c, color, shade, alpha: opts.alpha ?? 1, sea: Boolean(opts.sea) });
}

function quad(list, a, b, c, d, color, opts) {
  tri(list, a, b, c, color, opts);
  tri(list, a, c, d, color, opts);
}

function addBox(list, cx, cy, cz, w, h, d, color, accent) {
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const y0 = cy, y1 = cy + h;
  const z0 = cz - d / 2, z1 = cz + d / 2;
  const p = [
    { x: x0, y: y0, z: z0 }, { x: x1, y: y0, z: z0 }, { x: x1, y: y0, z: z1 }, { x: x0, y: y0, z: z1 },
    { x: x0, y: y1, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 },
  ];
  quad(list, p[4], p[5], p[6], p[7], color);
  quad(list, p[0], p[1], p[5], p[4], color);
  quad(list, p[1], p[2], p[6], p[5], color);
  quad(list, p[2], p[3], p[7], p[6], color);
  quad(list, p[3], p[0], p[4], p[7], color);
  if (accent) quad(list, { x: x0, y: y1 + 0.2, z: z0 }, { x: x1, y: y1 + 0.2, z: z0 }, { x: x1, y: y1 + 0.2, z: z1 }, { x: x0, y: y1 + 0.2, z: z1 }, accent);
}

function addPalm(list, x, y, z, height, rng) {
  const lean = range(rng, -0.18, 0.18);
  const base = { x, y, z };
  const mid = { x: x + lean * height * 0.5, y: y + height * 0.55, z: z + lean * height * 0.18 };
  const top = { x: x + lean * height, y: y + height, z: z + lean * height * 0.4 };
  // Two crossed, tapering trunk faces.
  for (const axis of [0, 1]) {
    const o = axis === 0 ? { x: 0.85, z: 0 } : { x: 0, z: 0.85 };
    quad(list,
      { x: base.x - o.x, y: base.y, z: base.z - o.z },
      { x: base.x + o.x, y: base.y, z: base.z + o.z },
      { x: mid.x + o.x * 0.65, y: mid.y, z: mid.z + o.z * 0.65 },
      { x: mid.x - o.x * 0.65, y: mid.y, z: mid.z - o.z * 0.65 }, C.trunk);
    quad(list,
      { x: mid.x - o.x * 0.65, y: mid.y, z: mid.z - o.z * 0.65 },
      { x: mid.x + o.x * 0.65, y: mid.y, z: mid.z + o.z * 0.65 },
      { x: top.x + o.x * 0.32, y: top.y, z: top.z + o.z * 0.32 },
      { x: top.x - o.x * 0.32, y: top.y, z: top.z - o.z * 0.32 }, C.trunk);
  }
  const spread = height * 0.42;
  const count = 6;
  const phase = rng() * Math.PI * 2;
  for (let i = 0; i < count; i += 1) {
    const ang = phase + (i * Math.PI * 2) / count;
    const dx = Math.cos(ang) * spread;
    const dz = Math.sin(ang) * spread;
    const tip = { x: top.x + dx, y: top.y - height * 0.21, z: top.z + dz };
    const side = { x: -Math.sin(ang) * height * 0.105, y: 0, z: Math.cos(ang) * height * 0.105 };
    tri(list, top, { x: tip.x + side.x, y: tip.y, z: tip.z + side.z }, tip,
      i % 2 ? C.palm2 : C.palm);
    tri(list, top, tip, { x: tip.x - side.x, y: tip.y, z: tip.z - side.z }, C.palm);
  }
}

function addIsland(list, island) {
  const rng = makeRng(island.seed);
  const n = island.volcano ? 16 : 11;
  const outer = [];
  const inner = [];
  for (let i = 0; i < n; i += 1) {
    const ang = (i / n) * Math.PI * 2;
    const wobble = 0.86 + rng() * 0.28;
    const r = island.r * wobble;
    outer.push({ x: island.x + Math.cos(ang) * r * 1.1, y: 0.2, z: island.z + Math.sin(ang) * r * 1.1 });
    inner.push({ x: island.x + Math.cos(ang) * r * 0.87, y: island.h, z: island.z + Math.sin(ang) * r * 0.87 });
  }
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    quad(list, outer[i], outer[j], inner[j], inner[i], C.sand, { shade: 0.94 });
    tri(list, { x: island.x, y: island.h, z: island.z }, inner[i], inner[j], (i % 3 === 0 ? C.grass2 : C.grass), { shade: 0.95 });
    if (!island.volcano) {
      const a = { x: inner[i].x, y: 0, z: inner[i].z };
      const b = { x: inner[j].x, y: 0, z: inner[j].z };
      quad(list, a, b, inner[j], inner[i], i % 2 ? C.grassDark : C.rock, { shade: 0.82 });
    }
  }
  if (island.volcano) {
    const peak = { x: island.x + 26, y: VOLCANO.height, z: island.z + 12 };
    const craterR = 30;
    const rim = [];
    for (let i = 0; i < n; i += 1) {
      const ang = (i / n) * Math.PI * 2;
      rim.push({
        x: peak.x + Math.cos(ang) * craterR * (0.8 + rng() * 0.4),
        y: peak.y - 14 + rng() * 13,
        z: peak.z + Math.sin(ang) * craterR * (0.8 + rng() * 0.4),
      });
    }
    for (let i = 0; i < n; i += 1) {
      const j = (i + 1) % n;
      tri(list, inner[i], inner[j], rim[j], i % 2 ? C.volcano : C.volcano2, { shade: 0.9 });
      tri(list, inner[i], rim[j], rim[i], i % 2 ? C.volcano2 : C.volcano, { shade: 0.86 });
      tri(list, peak, rim[i], rim[j], C.lava, { shade: 0.55, alpha: 1 });
    }
  } else {
    for (let i = 0; i < island.palms; i += 1) {
      const ang = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * island.r * 0.72;
      addPalm(list, island.x + Math.cos(ang) * r, island.h, island.z + Math.sin(ang) * r, range(rng, 13, 23), rng);
    }
  }
  if (island.lighthouse) {
    const x = island.x + island.r * 0.36;
    const z = island.z - island.r * 0.18;
    addBox(list, x, island.h, z, 9, 42, 9, C.town);
    addBox(list, x, island.h + 42, z, 13, 7, 13, C.lava);
    addBox(list, x, island.h + 49, z, 7, 6, 7, C.white);
  }
  if (island.town) {
    for (let i = 0; i < 9; i += 1) {
      const ang = rng() * Math.PI * 2;
      const r = island.r * range(rng, 0.15, 0.62);
      const w = range(rng, 9, 17);
      const h = range(rng, 12, 34);
      addBox(list, island.x + Math.cos(ang) * r, island.h, island.z + Math.sin(ang) * r,
        w, h, w, i % 3 === 0 ? C.town : C.townRoof);
    }
  }
}

function addSea(list, seed) {
  const rng = makeRng(seed + 900);
  const step = 210;
  for (let x = -1680; x < 1690; x += step) {
    for (let z = -630; z < 2940; z += step) {
      const shade = 0.9 + rng() * 0.2;
      const pick = rng();
      const color = pick < 0.33 ? C.seaA : pick < 0.66 ? C.seaB : C.seaC;
      const a = { x, y: 0, z };
      const b = { x: x + step, y: 0, z };
      const c = { x: x + step, y: 0, z: z + step };
      const d = { x, y: 0, z: z + step };
      tri(list, a, b, c, color, { shade, alpha: 1, sea: true });
      tri(list, a, c, d, color, { shade: shade * 0.98, alpha: 1, sea: true });
    }
  }
}

/** Carrier deck frame from its centre and final-approach heading. */
export function carrierFrame() {
  const dx = CARRIER.x - RINGS[7].x;
  const dz = CARRIER.z - RINGS[7].z;
  const heading = Math.atan2(dx, dz);
  const f = { x: Math.sin(heading), y: 0, z: Math.cos(heading) };
  const right = { x: Math.cos(heading), y: 0, z: -Math.sin(heading) };
  const centre = { x: CARRIER.x, y: CARRIER.deckY, z: CARRIER.z };
  const local = (x, y, z) => ({
    x: centre.x + right.x * x + f.x * z,
    y: centre.y + y,
    z: centre.z + right.z * x + f.z * z,
  });
  return {
    heading, f, right, centre, local,
    threshold: local(0, 0, -CARRIER.length * 0.45),
    aim: local(0, 0, -4),
    farEnd: local(0, 0, CARRIER.length * 0.45),
  };
}

function addCarrier(list) {
  const frame = carrierFrame();
  const L = CARRIER.length / 2;
  const W = CARRIER.width / 2;
  const p = (x, y, z) => frame.local(x, y, z);
  // Hull below the deck, with a tapered bow.
  quad(list, p(-W, -18, -L), p(W, -18, -L), p(W, -1, -L), p(-W, -1, -L), C.hull);
  quad(list, p(-W, -18, L * 0.6), p(W, -18, L * 0.6), p(W, -1, L * 0.6), p(-W, -1, L * 0.6), C.hull);
  quad(list, p(-W, -18, -L), p(-W, -18, L * 0.6), p(-W, -1, L * 0.6), p(-W, -1, -L), C.hull);
  quad(list, p(W, -18, -L), p(W, -18, L * 0.6), p(W, -1, L * 0.6), p(W, -1, -L), C.hull);
  tri(list, p(-W, -1, L * 0.6), p(W, -1, L * 0.6), p(0, -1, L), C.hull);
  quad(list, p(-W - 1, 0, -L), p(W + 1, 0, -L), p(W + 1, 0, L), p(-W - 1, 0, L), C.deck, { shade: 1 });
  quad(list, p(-W - 2, -0.4, -L), p(-W, -0.4, -L), p(-W, -0.4, L), p(-W - 2, -0.4, L), C.deckEdge);
  quad(list, p(W, -0.4, -L), p(W + 2, -0.4, -L), p(W + 2, -0.4, L), p(W, -0.4, L), C.deckEdge);
  for (let z = -L + 24; z < L - 12; z += 28) {
    quad(list, p(-2.4, 0.4, z), p(2.4, 0.4, z), p(2.4, 0.4, z + 11), p(-2.4, 0.4, z + 11), C.white, { shade: 1 });
  }
  for (const z of [-L * 0.44, -L * 0.12, L * 0.2, L * 0.46]) {
    quad(list, p(-W * 0.82, 0.5, z), p(W * 0.82, 0.5, z), p(W * 0.82, 0.5, z + 4), p(-W * 0.82, 0.5, z + 4), C.white, { shade: 0.95 });
  }
  // Island superstructure on the starboard edge, with coral mast light.
  const sx = W * 0.68;
  addBox(list, p(sx, 0, -18).x, CARRIER.deckY, p(sx, 0, -18).z, 16, 15, 38, C.white);
  addBox(list, p(sx, 0, -18).x, CARRIER.deckY + 15, p(sx, 0, -18).z, 10, 9, 18, C.deckEdge);
  addBox(list, p(sx, 0, -18).x, CARRIER.deckY + 24, p(sx, 0, -18).z, 2, 11, 2, C.white);
  addBox(list, p(sx, 0, -18).x, CARRIER.deckY + 35, p(sx, 0, -18).z, 3, 3, 3, C.lava);
  for (let z = -L + 16; z < L; z += 38) {
    addBox(list, p(-W + 4, 0, z).x, CARRIER.deckY, p(-W + 4, 0, z).z, 3, 2, 3, C.teal);
    addBox(list, p(W - 4, 0, z).x, CARRIER.deckY, p(W - 4, 0, z).z, 3, 2, 3, C.teal);
  }
  return frame;
}

export function buildWorld(seed = 20261126) {
  const triangles = [];
  addSea(triangles, seed);
  for (const island of ISLANDS) addIsland(triangles, island);
  const frame = addCarrier(triangles);
  const rings = RINGS.map((r, i) => {
    const dir = ringDirection(i);
    return { ...r, index: i, dir, normal: dir };
  });
  return { triangles, rings, frame, seed };
}

export function targetFor(state, world) {
  if (state.ringIndex < world.rings.length) return world.rings[state.ringIndex];
  return { ...world.frame.aim, radius: 15, landing: true };
}
