// Real Three.js WebGL renderer. The scene is golden-hour sky, teal sea, low-poly
// islands, a carrier and coral rings; the aeroplane is built from primitives.
// The locked HUD v10 stays a Canvas 2D overlay on a transparent canvas above it.

import { DESIGN_H, DESIGN_W, PAINTS, RINGS, SUN_DIR } from './config.js';
import { aircraftBasis, makeCamera } from './math3d.js';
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
        float cloud = smoothstep(0.52, 0.86, band) * smoothstep(0.015, 0.16, d.y) *
                      (1.0 - smoothstep(0.36, 0.72, d.y));
        col = mix(col, vec3(1.0, 0.89, 0.76), cloud * 0.24);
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
 * A readable prop aeroplane from the new 3/4 chase view: a long, deep cream
 * fuselage with a shaded keel and tail cone, a coral fin and accents, and a
 * smaller translucent prop so the nose stays visible. Visual model only.
 */
function createPlaneModel() {
  const group = new T.Group();
  const body = new T.MeshLambertMaterial({ color: 0xF7F1E2, flatShading: true, side: T.DoubleSide });
  const accent = new T.MeshLambertMaterial({ color: 0xFF6B4A, flatShading: true, side: T.DoubleSide });
  const glass = new T.MeshLambertMaterial({ color: 0x24545E, flatShading: true, side: T.DoubleSide });
  const dark = new T.MeshLambertMaterial({ color: 0x334052, flatShading: true, side: T.DoubleSide });
  const keelMat = new T.MeshLambertMaterial({ color: 0xC9AE86, flatShading: true, side: T.DoubleSide });
  const propMat = new T.MeshLambertMaterial({
    color: 0x5D5A55, transparent: true, opacity: 0.58, flatShading: true, side: T.DoubleSide,
  });

  // Longer and deeper than the old wing-bar silhouette; the keel and tapered
  // cone add a readable body line between the tail and the nose.
  const fuselage = new T.Mesh(new T.CylinderGeometry(0.78, 0.6, 11.6, 8), body);
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);
  const keel = new T.Mesh(new T.BoxGeometry(0.86, 0.3, 10.4), keelMat);
  keel.position.set(0, -0.62, -0.1);
  group.add(keel);
  const nose = new T.Mesh(new T.ConeGeometry(0.78, 2.0, 8), body);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 6.8;
  group.add(nose);
  const spinner = new T.Mesh(new T.ConeGeometry(0.42, 1.0, 8), accent);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 7.7;
  group.add(spinner);
  const tailCone = new T.Mesh(new T.ConeGeometry(0.6, 2.6, 8), keelMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.z = -7.0;
  group.add(tailCone);
  const tailTip = new T.Mesh(new T.ConeGeometry(0.28, 0.8, 8), accent);
  tailTip.rotation.x = -Math.PI / 2;
  tailTip.position.z = -8.5;
  group.add(tailTip);

  const wing = new T.Mesh(new T.BoxGeometry(14.8, 0.26, 2.7), body);
  wing.position.set(0, 0.02, 0.3);
  group.add(wing);
  for (const side of [-1, 1]) {
    const tip = new T.Mesh(new T.BoxGeometry(1.3, 0.28, 1.9), accent);
    tip.position.set(side * 6.75, 0.03, 0.4);
    group.add(tip);
    const stripe = new T.Mesh(new T.BoxGeometry(3.2, 0.05, 0.6), accent);
    stripe.position.set(side * 3.5, 0.18, 0.6);
    group.add(stripe);
  }
  const tailFin = new T.Mesh(new T.BoxGeometry(0.32, 3.4, 2.8), accent);
  tailFin.position.set(0, 1.75, -5.7);
  group.add(tailFin);
  const tailPlane = new T.Mesh(new T.BoxGeometry(5.4, 0.22, 1.7), body);
  tailPlane.position.set(0, 0.32, -6.0);
  group.add(tailPlane);
  const canopy = new T.Mesh(new T.SphereGeometry(0.95, 9, 6), glass);
  canopy.scale.set(1, 0.64, 1.8);
  canopy.position.set(0, 0.66, 1.5);
  group.add(canopy);
  const spine = new T.Mesh(new T.BoxGeometry(0.44, 0.08, 8.4), accent);
  spine.position.set(0, 0.58, 0.1);
  group.add(spine);

  const prop = new T.Group();
  prop.position.z = 8.0;
  for (let i = 0; i < 2; i += 1) {
    const blade = new T.Mesh(new T.BoxGeometry(0.22, 3.6, 0.1), propMat);
    blade.rotation.z = i * Math.PI / 2;
    prop.add(blade);
  }
  const hub = new T.Mesh(new T.SphereGeometry(0.42, 8, 6), accent);
  prop.add(hub);
  group.add(prop);

  const gear = new T.Group();
  for (const side of [-1, 1]) {
    const strut = new T.Mesh(new T.BoxGeometry(0.14, 1.5, 0.14), dark);
    strut.position.set(side * 2.1, -0.9, 0.4);
    gear.add(strut);
    const wheel = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.22, 8), dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 2.1, -1.65, 0.4);
    gear.add(wheel);
  }
  gear.visible = false;
  group.add(gear);
  return { group, prop, gear, body, accent };
}

function createTrail(color, opacity) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9 * 3), 3));
  const line = new T.Line(geometry, new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  line.frustumCulled = false;
  return line;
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
  scene.fog = new T.Fog(0xD6A078, 480, 2600);
  scene.add(new T.HemisphereLight(0xFFE3B8, 0x0C3B45, 0.92));
  scene.add(new T.AmbientLight(0xFFF0DC, 0.42));
  const sun = new T.DirectionalLight(0xFFD5A4, 1.35);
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
    const cam = makeCamera(state.plane, state.camDir, state.cameraMode, w, h, state.camera);

    // Match the HUD's low principal point exactly: the Canvas camera puts its centre
    // at cy=0.60h (chase) or 0.55h (cockpit); m[9] shifts the WebGL projection by it.
    camera.fov = (2 * Math.atan(h / (2 * cam.focal)) * 180) / Math.PI;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = 2 * (cam.cy / h - 0.5);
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
    scene.fog.color.setHex(0xD6A078);

    if (world) {
      world.glare.material.uniforms.uCam.value.copy(camera.position);
      world.ringMeshes.forEach((entry, i) => {
        const active = i === state.ringIndex;
        entry.bright.material.opacity = i < state.ringIndex ? 0.22 : active ? 1 : 0.48;
        entry.halo.visible = active;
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
    model.gear.visible = Boolean(state.plane.gearDown);
    const paint = PAINTS.find((p) => p.id === state.paint) ?? PAINTS[0];
    // Keep the selected paint but warm it down to cream so the fuselage reads
    // against both the amber sky and the teal sea instead of looking all-white.
    model.body.color.set(paint.body).multiplyScalar(0.92);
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
