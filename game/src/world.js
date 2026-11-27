// The Nusantara archipelago as real Three.js meshes: faceted teal water with a
// procedural sun glare, sand-fringed islands, palms, a lighthouse, a coastal town,
// a volcano, eight coral rings and an aircraft carrier with a readable deck.
// Every vertex comes from the seeded generator below; no textures or models load.

import { CARRIER, ISLANDS, RINGS, SUN_DIR, VOLCANO, ringDirection } from './config.js';
import { makeRng, range } from './rng.js';

const T = globalThis.THREE;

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
  pine: rgb('#2F6B4B'), pine2: rgb('#24543C'),
  town: rgb('#EADDBE'), townRoof: rgb('#CD8A69'), roofRed: rgb('#C4553F'),
  volcano: rgb('#334052'), volcano2: rgb('#3E4A5C'), lava: rgb('#FF6B4A'),
  smoke: rgb('#E9D3BC'), smoke2: rgb('#B9A9A2'),
  hull: rgb('#24414D'), deck: rgb('#435C66'), deckEdge: rgb('#5A7884'),
  white: rgb('#F5E6C8'), teal: rgb('#2EC4B6'),
};

/** A small conical pine: three stacked dark-green tiers, seeded and untextured. */
function addPine(acc, x, y, z, height) {
  const top = { x, y: y + height, z };
  for (let tier = 0; tier < 3; tier += 1) {
    const baseY = y + height * (0.10 + tier * 0.20);
    const radius = height * (0.34 - tier * 0.075);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const b = ((i + 1) / 6) * Math.PI * 2;
      const p = { x: x + Math.cos(a) * radius, y: baseY, z: z + Math.sin(a) * radius };
      const q = { x: x + Math.cos(b) * radius, y: baseY, z: z + Math.sin(b) * radius };
      tri(acc, { x: top.x, y: y + height * (0.52 + tier * 0.16), z: top.z }, p, q,
        i % 2 ? C.pine : C.pine2);
    }
  }
}

/** Accumulate flat-shaded triangles as a non-indexed BufferGeometry. */
function accumulator() {
  return { position: [], color: [] };
}

function tri(acc, a, b, c, color) {
  acc.position.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < 3; i += 1) acc.color.push(color[0] / 255, color[1] / 255, color[2] / 255);
}

function quad(acc, a, b, c, d, color) {
  tri(acc, a, b, c, color);
  tri(acc, a, c, d, color);
}

function meshOf(acc, options = {}) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(acc.position, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(acc.color, 3));
  geometry.computeVertexNormals();
  const { unlit, ...materialOptions } = options;
  const Material = unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial;
  return new T.Mesh(geometry, new Material({
    vertexColors: true, flatShading: true, side: T.DoubleSide, ...materialOptions,
  }));
}

function box(parent, w, h, d, color, x, y, z) {
  // Flat landmark colours stay true under the mirrored HUD projection: a lit
  // top face would otherwise read as a back face and lose the sun's fill.
  const mesh = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    new T.MeshBasicMaterial({ color: new T.Color().setRGB(color[0] / 255, color[1] / 255, color[2] / 255), side: T.DoubleSide }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addPalm(acc, x, y, z, height, rng) {
  const lean = range(rng, -0.18, 0.18);
  const base = { x, y, z };
  const mid = { x: x + lean * height * 0.5, y: y + height * 0.55, z: z + lean * height * 0.18 };
  const top = { x: x + lean * height, y: y + height, z: z + lean * height * 0.4 };
  for (const axis of [0, 1]) {
    const o = axis === 0 ? { x: 0.85, z: 0 } : { x: 0, z: 0.85 };
    quad(acc,
      { x: base.x - o.x, y: base.y, z: base.z - o.z },
      { x: base.x + o.x, y: base.y, z: base.z + o.z },
      { x: mid.x + o.x * 0.65, y: mid.y, z: mid.z + o.z * 0.65 },
      { x: mid.x - o.x * 0.65, y: mid.y, z: mid.z - o.z * 0.65 }, C.trunk);
    quad(acc,
      { x: mid.x - o.x * 0.65, y: mid.y, z: mid.z - o.z * 0.65 },
      { x: mid.x + o.x * 0.65, y: mid.y, z: mid.z + o.z * 0.65 },
      { x: top.x + o.x * 0.32, y: top.y, z: top.z + o.z * 0.32 },
      { x: top.x - o.x * 0.32, y: top.y, z: top.z - o.z * 0.32 }, C.trunk);
  }
  const spread = height * 0.42;
  const phase = rng() * Math.PI * 2;
  for (let i = 0; i < 6; i += 1) {
    const ang = phase + (i * Math.PI * 2) / 6;
    const tip = { x: top.x + Math.cos(ang) * spread, y: top.y - height * 0.21, z: top.z + Math.sin(ang) * spread };
    const side = { x: -Math.sin(ang) * height * 0.105, y: 0, z: Math.cos(ang) * height * 0.105 };
    tri(acc, top, { x: tip.x + side.x, y: tip.y, z: tip.z + side.z }, tip, i % 2 ? C.palm2 : C.palm);
    tri(acc, top, tip, { x: tip.x - side.x, y: tip.y, z: tip.z - side.z }, C.palm);
  }
}

function addIsland(acc, island) {
  const rng = makeRng(island.seed);
  const n = island.volcano ? 16 : 11;
  const outer = [];
  const inner = [];
  for (let i = 0; i < n; i += 1) {
    const ang = (i / n) * Math.PI * 2;
    const r = island.r * (0.86 + rng() * 0.28);
    outer.push({ x: island.x + Math.cos(ang) * r * 1.1, y: 0.2, z: island.z + Math.sin(ang) * r * 1.1 });
    inner.push({ x: island.x + Math.cos(ang) * r * 0.87, y: island.h, z: island.z + Math.sin(ang) * r * 0.87 });
  }
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    quad(acc, outer[i], outer[j], inner[j], inner[i], C.sand);
    tri(acc, { x: island.x, y: island.h, z: island.z }, inner[i], inner[j], i % 3 === 0 ? C.grass2 : C.grass);
    if (!island.volcano) {
      const a = { x: inner[i].x, y: 0, z: inner[i].z };
      const b = { x: inner[j].x, y: 0, z: inner[j].z };
      quad(acc, a, b, inner[j], inner[i], i % 2 ? C.grassDark : C.rock);
    }
  }
  if (island.volcano) {
    const peak = { x: island.x + 26, y: VOLCANO.height, z: island.z + 12 };
    const rim = [];
    for (let i = 0; i < n; i += 1) {
      const ang = (i / n) * Math.PI * 2;
      rim.push({
        x: peak.x + Math.cos(ang) * 30 * (0.8 + rng() * 0.4),
        y: peak.y - 14 + rng() * 13,
        z: peak.z + Math.sin(ang) * 30 * (0.8 + rng() * 0.4),
      });
    }
    for (let i = 0; i < n; i += 1) {
      const j = (i + 1) % n;
      tri(acc, inner[i], inner[j], rim[j], i % 2 ? C.volcano : C.volcano2);
      tri(acc, inner[i], rim[j], rim[i], i % 2 ? C.volcano2 : C.volcano);
      tri(acc, peak, rim[i], rim[j], C.lava);
    }
  } else {
    for (let i = 0; i < island.palms; i += 1) {
      const ang = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * island.r * 0.72;
      addPalm(acc, island.x + Math.cos(ang) * r, island.h, island.z + Math.sin(ang) * r, range(rng, 13, 23), rng);
    }
    // A separate grove of conical pines gives each island a second tree silhouette.
    for (let i = 0; i < Math.round(island.palms * 0.7); i += 1) {
      const ang = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * island.r * 0.68;
      addPine(acc, island.x + Math.cos(ang) * r, island.h, island.z + Math.sin(ang) * r, range(rng, 17, 30));
    }
  }
  // Landmarks use real boxes, so they read from a distance at thumbnail size.
  if (island.lighthouse) {
    const x = island.x + island.r * 0.36;
    const z = island.z - island.r * 0.18;
    return { island, lighthouse: { x, y: island.h, z } };
  }
  if (island.town) {
    const houses = [];
    for (let i = 0; i < 9; i += 1) {
      const ang = rng() * Math.PI * 2;
      const r = island.r * range(rng, 0.15, 0.62);
      houses.push({
        x: island.x + Math.cos(ang) * r, z: island.z + Math.sin(ang) * r,
        w: range(rng, 9, 17), h: range(rng, 12, 34), i,
      });
    }
    return { island, houses };
  }
  return null;
}

function addSea() {
  const acc = accumulator();
  const step = 210;
  // One calm teal across the whole water: the old per-cell three-tone choice
  // read as a checkered/noisy sparkle grid at chase-camera distance.
  for (let x = -1680; x < 1690; x += step) {
    for (let z = -630; z < 2940; z += step) {
      const a = { x, y: 0, z };
      const b = { x: x + step, y: 0, z };
      const c = { x: x + step, y: 0, z: z + step };
      const d = { x, y: 0, z: z + step };
      tri(acc, a, b, c, C.seaA);
      tri(acc, a, c, d, C.seaA);
    }
  }
  // The mirrored HUD projection can leave sea facets facing away from the sun;
  // unlit vertex colours keep the teal readable in every camera mode.
  return meshOf(acc, { unlit: true });
}

/** An additive specular highlight that follows the low golden sun across the water. */
function addSunGlare() {
  const geometry = new T.PlaneGeometry(7000, 7000, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  const material = new T.ShaderMaterial({
    uniforms: {
      uSun: { value: new T.Vector3(SUN_DIR.x, SUN_DIR.y, SUN_DIR.z).normalize() },
      uCam: { value: new T.Vector3() },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 uSun;
      uniform vec3 uCam;
      varying vec3 vWorld;
      void main() {
        vec3 sun = normalize(uSun);
        vec3 view = normalize(uCam - vWorld);
        vec3 reflected = reflect(-view, vec3(0.0, 1.0, 0.0));
        float alignment = pow(max(dot(reflected, sun), 0.0), 10.0);
        // Keep the highlight in a narrow band under the sun's azimuth: a low
        // sun otherwise washes the whole flat sea amber and hides the teal.
        vec3 toPoint = normalize(vec3(vWorld.x - uCam.x, 0.0, vWorld.z - uCam.z));
        vec3 sunFlat = normalize(vec3(sun.x, 0.0, sun.z));
        float band = pow(max(dot(toPoint, sunFlat), 0.0), 6.0);
        // Soft, sparse glints only inside the sun band; no sine product at
        // grid frequency, so the water reads as calm teal with a warm glare.
        float wave = sin(vWorld.x * 0.012 + vWorld.z * 0.009) *
                     sin(vWorld.z * 0.010 - vWorld.x * 0.006);
        float glint = smoothstep(0.86, 0.98, wave) * 0.22;
        float intensity = clamp(alignment * band * (0.72 + glint) * 1.05, 0.0, 1.0);
        gl_FragColor = vec4(vec3(1.0, 0.74, 0.46) * intensity, intensity * 0.82);
      }
    `,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.position.y = 0.25;
  mesh.renderOrder = 3;
  return mesh;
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

function addCarrier() {
  const frame = carrierFrame();
  const L = CARRIER.length / 2;
  const W = CARRIER.width / 2;
  const group = new T.Group();
  group.position.set(CARRIER.x, CARRIER.deckY, CARRIER.z);
  group.rotation.y = frame.heading;

  // Hull and deck: the deck is the brightest, largest surface in the approach.
  box(group, CARRIER.width + 4, 18, CARRIER.length - 18, C.hull, 0, -9.6, -9);
  const wedge = accumulator();
  quad(wedge, { x: -W - 2, y: -18, z: L - 18 }, { x: W + 2, y: -18, z: L - 18 },
    { x: 0, y: -1, z: L + 14 }, { x: 0, y: -18, z: L + 14 }, C.hull);
  tri(wedge, { x: -W - 2, y: -18, z: L - 18 }, { x: 0, y: -1, z: L + 14 }, { x: -W - 2, y: -1, z: L - 18 }, C.hull);
  tri(wedge, { x: W + 2, y: -18, z: L - 18 }, { x: W + 2, y: -1, z: L - 18 }, { x: 0, y: -1, z: L + 14 }, C.hull);
  const bow = meshOf(wedge);
  bow.position.copy(group.position);
  bow.rotation.y = frame.heading;
  box(group, CARRIER.width + 3, 1.2, CARRIER.length, C.deck, 0, -0.6, 0);
  box(group, 2.6, 1.7, CARRIER.length, C.deckEdge, -W - 0.8, -0.4, 0);
  box(group, 2.6, 1.7, CARRIER.length, C.deckEdge, W + 0.8, -0.4, 0);

  // Centreline dashes and touchdown bars, all raised clear of the deck surface.
  for (let z = -L + 24; z < L - 12; z += 28) {
    box(group, 4.8, 0.16, 11, C.white, 0, 0.18, z + 5.5);
  }
  for (const z of [-L * 0.44, -L * 0.12, L * 0.2, L * 0.46]) {
    box(group, CARRIER.width * 0.78, 0.16, 4, C.white, 0, 0.18, z + 2);
  }
  box(group, CARRIER.width * 0.7, 0.18, 2.4, C.teal, 0, 0.2, -L * 0.46);
  // PAPI lamps and arresting wires read as a real approach at close range.
  for (const x of [-22, -13, 13, 22]) {
    box(group, 3.2, 2.2, 3.2, x < 0 ? C.lava : C.white, x, 1.1, -60);
  }
  for (const z of [-46, -16, 14, 44]) {
    box(group, CARRIER.width * 0.76, 0.22, 0.9, C.white, 0, 0.36, z);
  }

  // A deliberately compact island superstructure on the starboard edge.
  const sx = W * 0.7;
  // Compact, aft island: it frames the deck without filling the landing shot.
  box(group, 12, 11, 26, C.white, sx, 6.5, 52);
  box(group, 8, 7, 13, C.deckEdge, sx, 16, 52);
  box(group, 1.6, 8, 1.6, C.white, sx, 24, 52);
  box(group, 2.6, 2.6, 2.6, C.lava, sx, 29, 52);
  // Small teal deck-edge blocks were removed: they cluttered the runway edge.
  return { group, bow, frame };
}

/** Red suspension bridge across the channel beside the ring course. */
function addRedBridge(root) {
  // Farther down the course than the village: the whole span and its cables sit
  // inside both the hero chase frame and the ring-mouth frame.
  const z = 1250;
  const west = -356, east = -180;
  const deckY = 20;
  box(root, east - west, 2.6, 13, C.roofRed, (west + east) / 2, deckY, z);
  for (const x of [west, east]) {
    const islet = new T.Mesh(new T.ConeGeometry(21, 16, 8),
      new T.MeshBasicMaterial({ color: new T.Color().setRGB(...C.sand.map((v) => v / 255)), side: T.DoubleSide }));
    islet.position.set(x, 7, z);
    root.add(islet);
    box(root, 3.4, 38, 3.4, C.white, x, deckY + 19, z);
    box(root, 10, 2.4, 15, C.roofRed, x, deckY + 38, z);
  }
  // Two sagging cables and their hangers, drawn as real line geometry.
  const positions = [];
  const sag = (t) => deckY + 34 - Math.sin(t * Math.PI) * 15;
  for (const side of [-6.5, 6.5]) {
    for (let i = 0; i < 24; i += 1) {
      const t0 = i / 24, t1 = (i + 1) / 24;
      const x0 = west + (east - west) * t0, x1 = west + (east - west) * t1;
      positions.push(x0, sag(t0), z + side, x1, sag(t1), z + side);
      if (i % 3 === 0) positions.push(x0, sag(t0), z + side, x0, deckY + 2, z + side);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  root.add(new T.LineSegments(geometry,
    new T.LineBasicMaterial({ color: 0xF5E6C8, transparent: true, opacity: 0.78 })));
}

/** Island runway and control tower, readable from the hero chase view. */
function addIslandRunway(root, x, z, y) {
  box(root, 186, 1.4, 22, C.sand, x, y + 1, z);
  for (let i = -3; i <= 3; i += 1) box(root, 13, 0.35, 5, C.white, x + i * 24, y + 1.9, z);
  box(root, 4, 0.4, 20, C.roofRed, x - 88, y + 1.9, z);
  box(root, 13, 28, 13, C.white, x + 26, y + 15, z + 44);
  box(root, 20, 4, 20, C.roofRed, x + 26, y + 32, z + 44);
}

/** Layered drifting smoke above the volcano, never a plain grey cone. */
function addVolcanoSmoke(root) {
  const smoke = new T.Group();
  for (let i = 0; i < 9; i += 1) {
    const puff = new T.Mesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({
      color: new T.Color().setRGB(...(i % 2 ? C.smoke : C.smoke2).map((v) => v / 255)),
      transparent: true, opacity: 0.40 - i * 0.018, depthWrite: false,
    }));
    puff.position.set(VOLCANO.x + 26 + i * 5 + Math.sin(i * 1.7) * 7,
      VOLCANO.height + 14 + i * 24, VOLCANO.z + 12 + i * 2);
    puff.scale.set(15 + i * 2.1, 10 + i * 1.4, 15 + i * 2.1);
    smoke.add(puff);
  }
  root.add(smoke);
}

/** One carrier escort on the route, close enough to read as a ship. */
function addEscortShip(root, frame) {
  const ship = new T.Group();
  // Port side of the carrier: visible beside the deck on final without hiding
  // the island superstructure on the starboard edge.
  ship.position.set(CARRIER.x - frame.right.x * 62, 0, CARRIER.z - frame.right.z * 62);
  ship.rotation.y = frame.heading;
  box(ship, 24, 10, 104, C.hull, 0, 7, 0);
  box(ship, 26, 1.4, 94, C.deck, 0, 12.6, 0);
  box(ship, 13, 13, 15, C.white, 0, 20, -20);
  box(ship, 2.2, 13, 2.2, C.white, 0, 32, -20);
  box(ship, 3.4, 3.4, 3.4, C.lava, 0, 39, -20);
  root.add(ship);
}

function makeRing(radius, dir, color, opacity, glow = false, tube = glow ? 2.6 : 2.1) {
  // Unlit coral keeps the locked #FF6B4A true under the warm scene lights;
  // the halo is a thin additive coral bloom, not a gold/cream wash.
  const ring = new T.Mesh(
    new T.TorusGeometry(radius, tube, 6, 26),
    new T.MeshBasicMaterial({
      color, transparent: true, opacity, depthWrite: !glow, side: T.DoubleSide,
      blending: glow ? T.AdditiveBlending : T.NormalBlending, fog: false,
    }),
  );
  const heading = Math.atan2(dir.x, dir.z);
  ring.rotation.y = heading;
  return ring;
}

export function buildWorld(seed = 20261126) {
  const T3 = T;
  const root = new T3.Group();
  const sea = addSea();
  const glare = addSunGlare();
  root.add(sea, glare);

  const land = accumulator();
  const landmarks = new T3.Group();
  for (const island of ISLANDS) {
    const detail = addIsland(land, island);
    if (!detail) continue;
    if (detail.lighthouse) {
      const l = detail.lighthouse;
      box(landmarks, 9, 42, 9, C.town, l.x, l.y + 21, l.z);
      box(landmarks, 13, 7, 13, C.lava, l.x, l.y + 45.5, l.z);
      box(landmarks, 7, 6, 7, C.white, l.x, l.y + 52, l.z);
    }
    for (const house of detail.houses ?? []) {
      const houseTop = detail.island.h + house.h;
      box(landmarks, house.w, house.h, house.w, C.town, house.x, houseTop - house.h / 2, house.z);
      // Gabled red roofs give the village a coral silhouette at thumbnail size.
      const hw = house.w / 2 + 1.4;
      const apex = { x: house.x, y: houseTop + house.w * 0.44, z: house.z };
      const corners = [
        { x: house.x - hw, y: houseTop, z: house.z - hw },
        { x: house.x + hw, y: houseTop, z: house.z - hw },
        { x: house.x + hw, y: houseTop, z: house.z + hw },
        { x: house.x - hw, y: houseTop, z: house.z + hw },
      ];
      for (let k = 0; k < 4; k += 1) {
        tri(land, apex, corners[k], corners[(k + 1) % 4], C.roofRed);
      }
    }
  }
  root.add(meshOf(land), landmarks);

  const carrier = addCarrier();
  root.add(carrier.group, carrier.bow);
  addRedBridge(root);
  addIslandRunway(root, -470, 1180, 20);
  addIslandRunway(root, -680, 1620, 20);
  addVolcanoSmoke(root);
  addEscortShip(root, carrier.frame);

  const rings = RINGS.map((r, i) => {
    const dir = ringDirection(i);
    return { ...r, index: i, dir, normal: dir };
  });
  const ringMeshes = rings.map((ring, i) => {
    const bright = makeRing(ring.radius, ring.dir, 0xFF6B4A, i === 0 ? 1 : 0.62);
    const halo = makeRing(ring.radius, ring.dir, 0xFF6B4A, 0.10, true);
    const group = new T3.Group();
    group.position.set(ring.x, ring.y, ring.z);
    group.add(bright, halo);
    root.add(group);
    return { group, bright, halo };
  });
  const aim = new T3.Group();
  aim.position.set(carrier.frame.aim.x, carrier.frame.aim.y, carrier.frame.aim.z);
  // Final approach ring: thin coral instead of the odd white arch.
  const aimRing = makeRing(12, carrier.frame.f, 0xFF6B4A, 0.78, false, 1.1);
  aim.add(aimRing);
  aim.visible = false;
  root.add(aim);

  return { root, sea, glare, landmarks, carrier: carrier.group, bow: carrier.bow,
    ringMeshes, aim, aimRing, rings, frame: carrier.frame, seed };
}

export function targetFor(state, world) {
  if (state.ringIndex < world.rings.length) return world.rings[state.ringIndex];
  return { ...world.frame.aim, radius: 15, landing: true };
}
