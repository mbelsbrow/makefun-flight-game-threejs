// Real Three.js WebGL renderer. The scene is golden-hour sky, teal sea, low-poly
// islands, a carrier and coral rings; the aeroplane is built from shaped surfaces.
// The locked HUD v10 stays a Canvas 2D overlay on a transparent canvas above it.

import { DESIGN_H, DESIGN_W, PAINTS, RINGS, SUN_DIR } from './config.js';
import { add, aircraftBasis, cross, makeCamera, mul, norm, sub } from './math3d.js';
import { drawHUD } from './hud.js';

const T = globalThis.THREE;
const V = (p) => new T.Vector3(p.x, p.y, p.z);

/** Procedural sunset sky: amber horizon, coral middle, deep dusk above, sun disc and thin cloud bands. */
function createSky() {
  const material = new T.ShaderMaterial({
    uniforms: { uSun: { value: new T.Vector3(SUN_DIR.x, SUN_DIR.y, SUN_DIR.z).normalize() } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSun;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y * 1.55 + 0.22, 0.0, 1.0);
        vec3 amber = vec3(0.97, 0.76, 0.47);
        vec3 coral = vec3(0.86, 0.47, 0.38);
        vec3 dusk = vec3(0.44, 0.31, 0.36);
        vec3 col = mix(amber, coral, smoothstep(0.0, 0.46, h));
        col = mix(col, dusk, smoothstep(0.46, 1.0, h));
        float sunAngle = max(dot(d, normalize(uSun)), 0.0);
        col += vec3(1.0, 0.82, 0.56) * pow(sunAngle, 32.0) * 0.10;
        col += vec3(1.0, 0.96, 0.82) * pow(sunAngle, 600.0) * 0.85;
        float band = sin(d.x * 8.0 + d.y * 21.0) * sin(d.z * 6.5 - d.y * 12.0);
        float cloud = smoothstep(0.48, 0.84, band) * smoothstep(0.015, 0.16, d.y) *
                      (1.0 - smoothstep(0.36, 0.72, d.y));
        col = mix(col, vec3(1.0, 0.89, 0.76), cloud * 0.26);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: T.DoubleSide, depthWrite: false, depthTest: false, fog: false,
  });
  const sky = new T.Mesh(new T.SphereGeometry(5000, 128, 96), material);
  sky.renderOrder = -1000;
  return sky;
}

/**
 * A low-poly prop aeroplane assembled from shaped surfaces rather than stacked
 * primitives: a lathed, tapered fuselage, custom tapered wings/stabiliser, a
 * proportional swept fin, a bubble canopy and a quiet two-blade prop.
 * This is a visual model only; the flight model never reads it.
 */

// (axial z, radius) stations. The barrel from -2.8 to 4.1 is about three times
// its 2.36 diameter; the nose and tail cones taper away from that barrel.
const FUSELAGE = [
  [-6.40, 0], [-6.00, 0.26], [-5.20, 0.50], [-4.20, 0.76], [-3.10, 0.98],
  [-2.80, 1.10], [-1.40, 1.16], [0.60, 1.18], [2.40, 1.12], [3.80, 0.98],
  [4.10, 0.92], [4.90, 0.70], [5.60, 0.42], [6.10, 0],
];

function radiusAt(z) {
  for (let i = 1; i < FUSELAGE.length; i += 1) {
    if (z <= FUSELAGE[i][0]) {
      const [z0, r0] = FUSELAGE[i - 1];
      const [z1, r1] = FUSELAGE[i];
      return r0 + ((r1 - r0) * (z - z0)) / (z1 - z0);
    }
  }
  return FUSELAGE[FUSELAGE.length - 1][1];
}

const point = (x, y, z) => ({ x, y, z });

function quadFaces(faces, a, b, c, d) {
  faces.push([a, b, c], [a, c, d]);
}

/** Non-indexed flat-shaded triangles: each facet catches the low sun itself. */
function solidMesh(faces, material) {
  const positions = [];
  for (const face of faces) {
    for (const v of face) positions.push(v.x, v.y, v.z);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry, material);
}

/** Thin tapered wing panel with slight dihedral and sweep; roots overlap the body. */
function wingPanel(faces, side, x0, x1, lead0, lead1, trail0, trail1, y0, y1, thick0, thick1) {
  const p = (x, y, z) => point(side * x, y, z);
  const rlt = p(x0, y0 + thick0 / 2, lead0);
  const rlb = p(x0, y0 - thick0 / 2, lead0);
  const rtt = p(x0, y0 + thick0 / 2, trail0);
  const rtb = p(x0, y0 - thick0 / 2, trail0);
  const tlt = p(x1, y1 + thick1 / 2, lead1);
  const tlb = p(x1, y1 - thick1 / 2, lead1);
  const ttt = p(x1, y1 + thick1 / 2, trail1);
  const ttb = p(x1, y1 - thick1 / 2, trail1);
  quadFaces(faces, rlt, tlt, ttt, rtt);
  quadFaces(faces, rlb, rtb, ttb, tlb);
  quadFaces(faces, rlt, rlb, tlb, tlt);
  quadFaces(faces, rtt, ttt, ttb, rtb);
  quadFaces(faces, tlt, tlb, ttb, ttt);
  quadFaces(faces, rlt, rtt, rtb, rlb);
}

/** Swept fin panel, thin enough to read as a tail rather than a billboard. */
function finPanel(faces, x, y0, y1, lead0, lead1, trail0, trail1) {
  const a = point(-x, y0, lead0), b = point(-x, y0, trail0);
  const c = point(-x, y1, lead1), d = point(-x, y1, trail1);
  const e = point(x, y0, lead0), f = point(x, y0, trail0);
  const g = point(x, y1, lead1), h = point(x, y1, trail1);
  quadFaces(faces, a, c, d, b);
  quadFaces(faces, e, f, h, g);
  quadFaces(faces, a, e, g, c);
  quadFaces(faces, b, d, h, f);
  quadFaces(faces, c, g, h, d);
}

/** Ribbon following the lathe radius, used for the keel and flank stripes. */
function fuselageStrip(faces, zs, a0, a1) {
  const at = (z, a) => {
    const r = radiusAt(z) * 1.012;
    return point(Math.sin(a) * r, Math.cos(a) * r, z);
  };
  for (let i = 1; i < zs.length; i += 1) {
    quadFaces(faces, at(zs[i - 1], a0), at(zs[i], a0), at(zs[i], a1), at(zs[i - 1], a1));
  }
}

function createPlaneModel() {
  const group = new T.Group();
  const body = new T.MeshLambertMaterial({ color: 0xF7F1E2, side: T.DoubleSide });
  const bodyFlat = new T.MeshLambertMaterial({ color: 0xF7F1E2, flatShading: true, side: T.DoubleSide });
  const accent = new T.MeshLambertMaterial({ color: 0xFF6B4A, flatShading: true, side: T.DoubleSide });
  const keelMat = new T.MeshLambertMaterial({ color: 0xC9AE86, flatShading: true, side: T.DoubleSide });
  const glass = new T.MeshLambertMaterial({
    color: 0x24545E, transparent: true, opacity: 0.82, side: T.DoubleSide,
  });
  const dark = new T.MeshLambertMaterial({ color: 0x334052, flatShading: true, side: T.DoubleSide });
  const propMat = new T.MeshLambertMaterial({
    color: 0x5D5A55, transparent: true, opacity: 0.55, flatShading: true, side: T.DoubleSide,
  });

  // One continuous lathe from tail point to nose point: a shaded, deep body
  // line rather than a cylinder with cones stuck on either end.
  const fuselage = new T.Mesh(
    new T.LatheGeometry(FUSELAGE.map(([z, r]) => new T.Vector2(r, z)), 14), body);
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);

  // Warm belly and two coral flank stripes follow the taper, so the underside
  // reads against the amber sky without a primitive keel box.
  const belly = [];
  fuselageStrip(belly, [-5.2, -4.2, -2.8, -1.0, 1.0, 2.8, 4.2], Math.PI * 0.68, Math.PI * 1.32);
  group.add(solidMesh(belly, keelMat));
  for (const side of [-1, 1]) {
    const stripe = [];
    fuselageStrip(stripe, [-2.4, -0.8, 0.9, 2.6, 3.5],
      side < 0 ? -0.60 : 0.42, side < 0 ? -0.42 : 0.60);
    group.add(solidMesh(stripe, accent));
  }

  // Wings: tapered, swept, slight dihedral; panel roots sit inside the barrel.
  for (const side of [-1, 1]) {
    const main = [];
    wingPanel(main, side, 0.45, 6.15, 1.85, 1.15, -1.50, -0.52, 0.12, 0.46, 0.34, 0.19);
    group.add(solidMesh(main, bodyFlat));
    const tip = [];
    wingPanel(tip, side, 6.15, 7.25, 1.15, 0.96, -0.52, -0.32, 0.46, 0.56, 0.19, 0.13);
    group.add(solidMesh(tip, accent));
  }

  // Horizontal stabiliser plus a short, swept fin: ~1.3 above the fuselage top
  // (about a third of the fuselage's overall height), never a tall slab.
  for (const side of [-1, 1]) {
    const stab = [];
    wingPanel(stab, side, 0.30, 2.65, -4.55, -4.95, -6.25, -5.85, 0.34, 0.44, 0.22, 0.13);
    group.add(solidMesh(stab, bodyFlat));
    const cap = [];
    wingPanel(cap, side, 2.65, 3.10, -4.95, -5.05, -5.85, -5.72, 0.44, 0.48, 0.13, 0.10);
    group.add(solidMesh(cap, accent));
  }
  const finBase = [], finTip = [];
  finPanel(finBase, 0.10, 0.82, 1.48, -4.20, -4.72, -6.15, -6.22);
  finPanel(finTip, 0.09, 1.48, 2.18, -4.72, -5.25, -6.22, -6.38);
  group.add(solidMesh(finBase, bodyFlat), solidMesh(finTip, accent));

  // Bubble canopy on the barrel and a slim coral rim: it reads as crewed from
  // the 3/4 chase view without covering the wing roots.
  const canopy = new T.Mesh(
    new T.SphereGeometry(0.82, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  canopy.scale.set(1, 0.70, 1.55);
  canopy.position.set(0, 1.10, 1.25);
  group.add(canopy);
  const rim = new T.Mesh(new T.TorusGeometry(0.82, 0.045, 4, 14), accent);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1, 1.55, 1);
  rim.position.set(0, 1.10, 1.25);
  group.add(rim);

  // Spinner cone hides the lathe's nose point; two slim, slightly twisted
  // blades leave most of the nose visible from behind.
  const spinner = new T.Mesh(new T.ConeGeometry(0.38, 0.92, 10), accent);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 6.14;
  group.add(spinner);
  const prop = new T.Group();
  prop.position.z = 6.30;
  const blades = [];
  for (const sign of [-1, 1]) {
    const a = point(-0.15, sign * 0.28, -0.03);
    const b = point(0.15, sign * 0.28, -0.03);
    const c = point(0.05, sign * 2.00, 0.08);
    const d = point(-0.05, sign * 2.00, 0.08);
    quadFaces(blades, a, b, c, d);
    quadFaces(blades, d, c, b, a);
  }
  prop.add(solidMesh(blades, propMat));
  group.add(prop);

  // A faint disc of prop wash makes the two-blade prop read as turning at speed,
  // and real navigation lamps pick out the wing tips and tail in the chase view.
  const wash = new T.Mesh(
    new T.CircleGeometry(2.05, 20),
    new T.MeshBasicMaterial({ color: 0xF5E6C8, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }),
  );
  wash.position.z = 6.34;
  group.add(wash);
  const lamp = (color, x, y, z, size) => {
    const mesh = new T.Mesh(new T.SphereGeometry(size, 8, 6), new T.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z);
    group.add(mesh);
  };
  lamp(0xFF6B4A, -7.24, 0.58, 1.02, 0.24);
  lamp(0x6FE8C2, 7.24, 0.58, 1.02, 0.24);
  lamp(0xF5E6C8, 0, 2.18, -6.30, 0.19);

  // Gear is only shown on final approach; wheels stay round, struts are slim.
  const gear = new T.Group();
  for (const side of [-1, 1]) {
    const strut = new T.Mesh(new T.CylinderGeometry(0.06, 0.11, 1.3, 6), dark);
    strut.position.set(side * 1.75, -1.10, 0.42);
    gear.add(strut);
    const wheel = new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 0.20, 10), dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 1.75, -1.78, 0.42);
    gear.add(wheel);
  }
  gear.visible = false;
  group.add(gear);
  return { group, prop, wash, gear, body, bodyMats: [body, bodyFlat], accent };
}

function createTrail(color, opacity) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9 * 3), 3));
  const line = new T.Line(geometry, new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  line.frustumCulled = false;
  return line;
}

/**
 * Staged ring-pass only: put the rig out to the side of the aircraft so its
 * full fuselage length reads, and aim at the gate approach so the coral ring
 * stays near frame centre. Nothing here feeds back into the flight model; the
 * HUD receives this same camera, so the diamond still sits over the real ring.
 */
function profileCamera(state, w, h) {
  const spec = state.camera;
  const dir = norm(state.camDir);
  const basis = aircraftBasis(state.plane.heading, state.plane.pitch, state.plane.roll);
  const base = add(sub(state.plane.pos, mul(dir, spec.distance)), { x: 0, y: spec.lift, z: 0 });
  const pos = add(base, mul(basis.right, spec.side));
  const forward = norm(sub(spec.look, pos));
  const right = norm(cross({ x: 0, y: 1, z: 0 }, forward));
  const up = cross(forward, right);
  const focal = h / (2 * Math.tan((58 * Math.PI) / 360));
  // A staged off-axis lens shift keeps the oblique airframe and the gate on the
  // same part of the screen without moving the flown plane, the gate or the HUD.
  return {
    pos, forward, right, up, focal,
    cx: spec.cx ?? w / 2, cy: spec.cy ?? h * 0.60, mode: state.cameraMode,
  };
}

export function createRenderer(hudCanvas) {
  const ctx = hudCanvas.getContext('2d');
  const glCanvas = document.createElement('canvas');
  glCanvas.id = 'scene';
  glCanvas.setAttribute('aria-hidden', 'true');
  hudCanvas.parentNode.insertBefore(glCanvas, hudCanvas);

  const renderer = new T.WebGLRenderer({
    canvas: glCanvas, antialias: true, alpha: false,
    preserveDrawingBuffer: true, powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x2A6F88, 1);

  const scene = new T.Scene();
  scene.fog = new T.Fog(0xE7B58B, 560, 2800);
  scene.add(new T.HemisphereLight(0xFFE3B8, 0x145160, 1.05));
  scene.add(new T.AmbientLight(0xFFF0DC, 0.56));
  const sun = new T.DirectionalLight(0xFFD5A4, 1.70);
  sun.position.set(SUN_DIR.x * 1200, SUN_DIR.y * 1200 + 500, SUN_DIR.z * 1200);
  scene.add(sun);
  const sky = createSky();
  scene.add(sky);

  const camera = new T.PerspectiveCamera(58, 1280 / 720, 0.35, 8000);
  const model = createPlaneModel();
  scene.add(model.group);
  const trails = [createTrail(0xF5E6C8, 0.26), createTrail(0xF5E6C8, 0.20)];
  trails.forEach((line) => scene.add(line));
  // The old best-lap ghost line was removed: projected ring-to-ring segments
  // read as a spiral of concentric circles. The HUD's dotted racing line is the
  // single subtle nose-to-next-ring guide.

  const burstPositions = new Float32Array(24 * 3);
  const burstGeometry = new T.BufferGeometry();
  burstGeometry.setAttribute('position', new T.BufferAttribute(burstPositions, 3));
  const burst = new T.Points(burstGeometry, new T.PointsMaterial({
    color: 0xFF6B4A, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false,
  }));
  burst.frustumCulled = false;
  scene.add(burst);

  let world = null;
  let w = 1280;
  let h = 720;
  let stats = { drawn: 0, maxArea: 0, maxWorldArea: 0, maxDetailArea: 0 };

  function resize(width, height) {
    w = Math.max(480, width);
    h = Math.max(480, height);
    renderer.setSize(w, h, false);
    hudCanvas.width = w;
    hudCanvas.height = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function updateTrails(state, basis) {
    const p = state.plane.pos;
    const visible = state.cameraMode !== 'cockpit' && state.plane.speed > 40;
    trails.forEach((line, k) => {
      line.visible = visible;
      if (!visible) return;
      const side = k === 0 ? -1 : 1;
      const arr = line.geometry.attributes.position.array;
      for (let i = 0; i < 9; i += 1) {
        const back = 4 + i * 7;
        const spread = i * 0.42;
        arr[i * 3] = p.x - basis.f.x * back + basis.right.x * side * (5.5 + spread);
        arr[i * 3 + 1] = p.y - basis.f.y * back + basis.up.y * 0.3;
        arr[i * 3 + 2] = p.z - basis.f.z * back + basis.right.z * side * (5.5 + spread);
      }
      line.geometry.attributes.position.needsUpdate = true;
    });
  }

  function updateBurst(state) {
    const flash = Math.max(state.effects.ringFlash, state.effects.crashFlash);
    burst.visible = flash > 0.02;
    if (!burst.visible) return;
    const crash = state.effects.crashFlash > state.effects.ringFlash;
    const centre = crash ? state.plane.pos : (RINGS[Math.min(RINGS.length - 1, Math.max(0, state.ringIndex - 1))]);
    for (let i = 0; i < 24; i += 1) {
      const ang = i * 2.399 + state.step * 0.06;
      const r = 10 + ((i * 13) % 26) * (1.5 - flash);
      burstPositions[i * 3] = centre.x + Math.cos(ang) * r;
      burstPositions[i * 3 + 1] = centre.y + Math.sin(ang * 1.7) * r * 0.8;
      burstPositions[i * 3 + 2] = centre.z + Math.sin(ang) * r;
    }
    burstGeometry.attributes.position.needsUpdate = true;
    burst.material.opacity = Math.min(1, flash);
  }

  function draw(state, nextWorld, options = {}) {
    if (nextWorld && nextWorld.root.parent !== scene) scene.add(nextWorld.root);
    world = nextWorld;
    const cam = state.camera?.profile && state.cameraMode !== 'cockpit'
      ? profileCamera(state, w, h)
      : makeCamera(state.plane, state.camDir, state.cameraMode, w, h, state.camera);

    // Match the HUD's low principal point exactly: the Canvas camera puts its centre
    // at cy=0.60h (chase) or 0.55h (cockpit); m[9] shifts the WebGL projection by it.
    camera.fov = (2 * Math.atan(h / (2 * cam.focal)) * 180) / Math.PI;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = 2 * (cam.cy / h - 0.5);
    // Match a horizontal lens shift as well: project() puts the principal point
    // at cam.cx, so the mirrored WebGL frustum needs m8 = 1 - 2*cx/w.
    camera.projectionMatrix.elements[8] = 1 - (2 * cam.cx) / w;
    // math3d's (right, up, forward) basis is left-handed when mapped to a WebGL
    // camera; build a proper right-handed basis and reflect clip X so the image
    // matches the locked HUD projection exactly. All scene materials are DoubleSide.
    camera.projectionMatrix.elements[0] *= -1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.position.set(cam.pos.x, cam.pos.y, cam.pos.z);
    camera.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
      V(cam.right).negate(), V(cam.up), V(cam.forward).negate(),
    ));
    sky.position.copy(camera.position);
    scene.fog.color.setHex(0xE7B58B);

    if (world) {
      world.glare.material.uniforms.uCam.value.copy(camera.position);
      world.ringMeshes.forEach((entry, i) => {
        // Only the current gate is drawn. Later gates line up behind it and
        // read as concentric circles inside the target; the HUD diamond is
        // the single marker. Passed gates stay hidden too — they are behind us.
        entry.group.visible = i === state.ringIndex;
        entry.bright.material.opacity = 1;
        entry.halo.visible = true;
      });
      world.aim.visible = state.ringIndex >= world.rings.length;
    }

    const basis = aircraftBasis(state.plane.heading, state.plane.pitch, state.plane.roll);
    model.group.visible = state.cameraMode !== 'cockpit';
    model.group.position.set(state.plane.pos.x, state.plane.pos.y, state.plane.pos.z);
    model.group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
      V(basis.right), V(basis.up), V(basis.f),
    ));
    model.prop.rotation.z = state.step * 0.42 + state.plane.speed * 0.015;
    model.wash.visible = state.cameraMode !== 'cockpit' && state.plane.speed > 35 * 0.514444;
    model.gear.visible = Boolean(state.plane.gearDown);
    const paint = PAINTS.find((p) => p.id === state.paint) ?? PAINTS[0];
    // Keep the selected paint but warm it down to cream so the fuselage reads
    // against both the amber sky and the teal sea instead of looking all-white.
    model.bodyMats.forEach((material) => material.color.set(paint.body).multiplyScalar(0.92));
    model.accent.color.set(paint.accent);

    updateTrails(state, basis);
    updateBurst(state);
    renderer.render(scene, camera);

    // The HUD is untouched v10 Canvas 2D, drawn over the WebGL frame.
    ctx.setTransform(w / DESIGN_W, 0, 0, h / DESIGN_H, 0, 0);
    ctx.clearRect(0, 0, DESIGN_W, DESIGN_H);
    drawHUD(ctx, state, world, cam, {
      w: DESIGN_W, h: DESIGN_H,
      input: options.input, mouseSteer: options.mouseSteer, muted: options.muted,
    });
    stats = { drawn: world ? world.ringMeshes.length + 4 : 4, maxArea: 0, maxWorldArea: 0, maxDetailArea: 0 };
    return cam;
  }

  return {
    draw, resize, camera, scene, renderer,
    get size() { return { w, h }; },
    get stats() { return { ...stats }; },
  };
}
