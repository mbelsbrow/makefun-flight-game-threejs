// Arcade flight model, ring gates, damage/respawn, and the graded carrier landing.
// It runs on a fixed timestep; the same inputs and seed always give the same state.

import { CARRIER, FIXED_STEP, ISLANDS, KT, PLANES, RINGS, START, MISSIONS, ringDirection } from './config.js';
import { clamp, forwardFrom, norm, smooth, sub } from './math3d.js';
import { carrierFrame, targetFor } from './world.js';

function readBest() {
  try {
    const raw = globalThis.localStorage?.getItem('nusantara-sky-run-best');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && Array.isArray(parsed.ghosts) ? parsed : null;
  } catch {
    return null;
  }
}

export function createState(options = {}) {
  const planeId = options.planeId ?? 'laju';
  const paint = options.paint ?? 'ivory';
  const missionId = options.missionId ?? 'run';
  const mission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
  const spec = PLANES.find((p) => p.id === planeId) ?? PLANES[0];
  const speed = (options.startKt ?? spec.minKt + (spec.maxKt - spec.minKt) * START.throttle) * KT;
  const plane = {
    pos: { x: START.x, y: START.y, z: START.z },
    heading: START.heading, pitch: -0.075, roll: 0,
    speed, throttle: START.throttle, planeId, spec,
    gearDown: false, wingDamage: 0,
    // Real consumables read by the new HUD: fuel burns with the throttle, and a
    // wing strike removes hull integrity until the respawn repairs it.
    fuel: 1,
  };
  const state = {
    plane, paint, mission, spec,
    step: 0, time: 0, remaining: mission.time,
    score: 0, combo: 0, ringIndex: 0, phase: 'fly',
    camDir: { x: 0, y: -0.13, z: 0.991 },
    cameraMode: options.cameraMode ?? 'chase',
    paused: false, result: null,
    lastRing: { ...START, radius: 20 },
    ringTimes: [],
    effects: { ringFlash: 0, crashFlash: 0, touchdown: 0, shake: 0, chime: 0 },
    events: [],
    landing: { sink: 0, centreError: 0, speedKt: 0, grade: '', armed: false },
    best: options.best ?? readBest(),
    inputs: { pitch: 0, roll: 0, rudder: 0, throttle: 0 },
    crashCount: 0,
  };
  return state;
}

export function saveBest(state) {
  try {
    const best = {
      score: state.score,
      ghosts: state.ringTimes.map((t, i) => ({ x: RINGS[i].x, y: RINGS[i].y, z: RINGS[i].z, t })),
    };
    if (!state.best || best.score > state.best.score) {
      globalThis.localStorage?.setItem('nusantara-sky-run-best', JSON.stringify(best));
      state.best = best;
    }
  } catch {
    /* localStorage is optional; the game never needs it. */
  }
}

function ringCrossed(prev, next, ring) {
  const d = ring.dir ?? ringDirection(ring.index ?? 0);
  const s0 = (prev.x - ring.x) * d.x + (prev.z - ring.z) * d.z;
  const s1 = (next.x - ring.x) * d.x + (next.z - ring.z) * d.z;
  if (!(s0 <= 0 && s1 > 0)) return null;
  const t = s1 === s0 ? 0 : -s0 / (s1 - s0);
  const px = prev.x + (next.x - prev.x) * t;
  const py = prev.y + (next.y - prev.y) * t;
  const pz = prev.z + (next.z - prev.z) * t;
  const ax = px - ring.x, ay = py - ring.y, az = pz - ring.z;
  const along = ax * d.x + az * d.z;
  const radial = Math.hypot(ax - along * d.x, ay, az - along * d.z);
  return radial <= (ring.radius ?? 20) + 1.5 ? { radial, y: py } : null;
}

function hitTerrain(plane) {
  if (plane.pos.y <= 2.5) return 'SEA';
  const frame = carrierFrame();
  const rx = plane.pos.x - frame.centre.x;
  const rz = plane.pos.z - frame.centre.z;
  const along = rx * frame.f.x + rz * frame.f.z;
  const across = rx * frame.right.x + rz * frame.right.z;
  if (Math.abs(along) < CARRIER.length / 2 && Math.abs(across) < CARRIER.width / 2 + 2 &&
      plane.pos.y < CARRIER.deckY - 1.5) return 'CARRIER DECK';
  for (const island of ISLANDS) {
    const dist = Math.hypot(plane.pos.x - island.x, plane.pos.z - island.z);
    if (dist < island.r * 0.86 && plane.pos.y < island.h + (island.volcano ? 200 : 2)) return 'ISLAND';
  }
  return null;
}

export function crash(state, why) {
  if (state.phase === 'crashed' || state.phase === 'done') return;
  state.phase = 'crashed';
  state.crashCount += 1;
  state.combo = 0;
  state.score = Math.max(0, state.score - 100);
  state.effects.crashFlash = 1;
  state.effects.shake = 1;
  state.plane.wingDamage = Math.min(0.75, state.plane.wingDamage + 0.28);
  state.landing.grade = 'WING STRIKE';
  state.events.push({ type: 'crash', why });
}

export function respawn(state, world) {
  const anchor = state.ringIndex < RINGS.length ? RINGS[Math.max(0, state.ringIndex - 1)] : RINGS[7];
  const next = state.ringIndex < RINGS.length ? world.rings[state.ringIndex] : world.frame.aim;
  const dir = norm({ x: next.x - anchor.x, y: 0, z: next.z - anchor.z });
  state.plane.pos = { x: anchor.x + dir.x * 28, y: anchor.y, z: anchor.z + dir.z * 28 };
  state.plane.heading = Math.atan2(dir.x, dir.z);
  state.plane.pitch = -0.06;
  state.plane.roll = 0;
  state.plane.speed = Math.max(state.spec.minKt, 85) * KT;
  state.plane.throttle = 0.7;
  state.plane.wingDamage = 0;
  state.plane.fuel = Math.max(0, state.plane.fuel - 0.05);
  state.camDir = { ...dir };
  state.phase = 'fly';
  state.effects.crashFlash = 0.35;
  state.landing.grade = '';
}

function checkLanding(state, world, prev, dt) {
  const frame = world.frame;
  const p = state.plane;
  const rx = p.pos.x - frame.centre.x;
  const rz = p.pos.z - frame.centre.z;
  const along = rx * frame.f.x + rz * frame.f.z;
  const across = rx * frame.right.x + rz * frame.right.z;
  const speedKt = p.speed / KT;
  const sink = Math.max(0, -(p.pos.y - prev.y) / Math.max(dt, 1e-5));
  state.landing.sink = sink;
  state.landing.speedKt = speedKt;
  state.landing.centreError = Math.abs(across);
  state.landing.armed = along < 0 && Math.abs(across) < 45 && p.pos.y < frame.centre.y + 65;
  p.gearDown = state.landing.armed || along < 45;
  if (Math.abs(along) < 26 && Math.abs(across) < CARRIER.width / 2 + 1) {
    if (p.pos.y <= frame.centre.y + 1.2) {
      const centreScore = Math.max(0, 1 - Math.abs(across) / 12);
      const speedScore = speedKt >= 48 && speedKt <= 135
        ? 1 - Math.abs(speedKt - 88) / 90 : 0.18;
      const sinkScore = clamp(1 - Math.abs(sink - 2.6) / 5.5, 0, 1);
      const quality = clamp(centreScore * 0.42 + speedScore * 0.3 + sinkScore * 0.28, 0, 1);
      if (sink > 8.5 || speedKt > 155) {
        crash(state, 'HARD LANDING');
        return;
      }
      const grade = quality > 0.86 ? 'PERFECT' : quality > 0.66 ? 'GOOD' : quality > 0.4 ? 'SAFE' : 'ROUGH';
      const points = Math.round((500 + 1800 * quality) * state.mission.landingWeight + state.remaining * 12);
      state.score += points;
      state.result = {
        grade, points, centre: Math.abs(across), speedKt, sink,
        text: `${grade} TRAP  +${points}`,
      };
      state.phase = 'done';
      state.effects.touchdown = 1;
      state.events.push({ type: 'landing', grade, points });
      saveBest(state);
    }
  }
}

/** One deterministic fixed step. `controls` is {pitch,roll,rudder,throttle}. */
export function stepState(state, world, controls, dt = FIXED_STEP) {
  if (state.paused || state.phase === 'done') return state;
  state.step += 1;
  const p = state.plane;
  const spec = p.spec;
  const c = controls ?? state.inputs;
  for (const key of ['pitch', 'roll', 'rudder', 'throttle']) state.inputs[key] = c[key] ?? 0;

  if (state.phase === 'crashed') {
    state.effects.crashFlash = Math.max(0, state.effects.crashFlash - dt * 0.8);
    state.effects.shake = Math.max(0, state.effects.shake - dt);
    state.events.push({ type: 'respawn-pending' });
    if (state.effects.crashFlash <= 0) respawn(state, world);
    return state;
  }

  state.time += dt;
  state.remaining = Math.max(0, state.remaining - dt);
  for (const key of Object.keys(state.effects)) state.effects[key] = Math.max(0, state.effects[key] - dt * 1.6);

  const prev = { ...p.pos };
  p.throttle = clamp(p.throttle + c.throttle * dt * 0.85, 0.05, 1);
  // 90-second sortie: a level throttle burns roughly a third of the tank.
  p.fuel = Math.max(0, p.fuel - (0.0035 + p.throttle * 0.0075) * dt);
  const stallFactor = p.speed / KT < spec.stallKt ? 0.55 : 1;
  const targetKt = spec.minKt + p.throttle * (spec.maxKt - spec.minKt);
  const target = targetKt * KT * stallFactor * (1 - Math.max(0, p.pitch) * 0.28);
  p.speed += clamp(target - p.speed, -spec.accel * 1.4 * dt, spec.accel * dt);
  p.speed = Math.max(18, p.speed);

  p.pitch = clamp(p.pitch + c.pitch * 0.72 * dt - p.pitch * 0.16 * dt, -0.44, 0.44);
  if (Math.abs(c.roll) < 0.02) {
    p.roll = smooth(p.roll, 0, spec.assist * 2.4, dt);
  } else {
    p.roll = clamp(p.roll + c.roll * spec.rollRate * dt, -1.05, 1.05);
  }
  const bankTurn = clamp(Math.tan(p.roll) * 9.81 * stallFactor / Math.max(p.speed, 25), -spec.turnRate, spec.turnRate);
  const rudderTurn = c.rudder * spec.turnRate * 0.34;
  p.heading += (bankTurn + rudderTurn) * dt;

  const fwd = forwardFrom(p.heading, p.pitch);
  const vertical = p.speed * Math.sin(p.pitch) - (1 - p.throttle) * 2.2 - (1 - spec.assist) * 0.5;
  p.pos.x += fwd.x * p.speed * Math.cos(p.pitch) * dt;
  p.pos.z += fwd.z * p.speed * Math.cos(p.pitch) * dt;
  p.pos.y += vertical * dt;

  const targetPoint = targetFor(state, world);
  const desired = norm({ x: targetPoint.x - p.pos.x, y: targetPoint.y - p.pos.y, z: targetPoint.z - p.pos.z });
  state.camDir = {
    x: smooth(state.camDir.x, desired.x, 2.4, dt),
    y: smooth(state.camDir.y, desired.y, 2.4, dt),
    z: smooth(state.camDir.z, desired.z, 2.4, dt),
  };
  const cd = norm(state.camDir);
  state.camDir = cd;

  if (state.phase === 'fly' && state.ringIndex < world.rings.length) {
    const ring = world.rings[state.ringIndex];
    const crossed = ringCrossed(prev, p.pos, ring);
    if (crossed) {
      state.ringIndex += 1;
      state.combo += 1;
      state.ringTimes.push(state.time);
      state.lastRing = { ...ring };
      const clean = crossed.radial < ring.radius * 0.45 ? 120 : 0;
      const gained = Math.round((250 + clean + state.combo * 45 + state.remaining * 2) * spec.scoreFactor);
      state.score += gained;
      state.effects.ringFlash = 1;
      state.effects.chime = 1;
      state.events.push({ type: 'ring', index: state.ringIndex, gained, combo: state.combo });
    }
  }

  if (state.ringIndex >= world.rings.length && state.phase === 'fly') {
    checkLanding(state, world, prev, dt);
  } else {
    const hit = hitTerrain(p);
    if (hit) crash(state, hit);
  }

  if (state.remaining <= 0 && state.phase !== 'done') {
    state.phase = 'done';
    state.result = { grade: 'TIME', points: 0, text: 'TIME UP — PRESS R TO FLY AGAIN' };
  }
  return state;
}

/**
 * The deterministic demonstration pilot: aims at the centre of the current ring (or
 * the carrier), holds a shallow descent, and eases the throttle back for the flare.
 * It uses exactly the same flight model and controls as a human player.
 */
export function autopilot(state, world) {
  const p = state.plane;
  const target = targetFor(state, world);
  const dx = target.x - p.pos.x;
  const dz = target.z - p.pos.z;
  const dy = target.y - p.pos.y;
  const wantedHeading = Math.atan2(dx, dz);
  let headingError = wantedHeading - p.heading;
  while (headingError > Math.PI) headingError -= Math.PI * 2;
  while (headingError < -Math.PI) headingError += Math.PI * 2;
  const dist = Math.max(1, Math.hypot(dx, dz));
  const wantedPitch = clamp(Math.atan2(dy, dist) * 1.15, -0.34, 0.2);
  const pitch = clamp((wantedPitch - p.pitch) * 3.2, -1, 1);
  const roll = clamp(headingError * 1.7 - p.roll * 1.4, -1, 1);
  const rudder = clamp(headingError * 0.8, -1, 1);
  // Controls pass a throttle *rate*; this converts the desired lever position.
  const throttleRate = (desired) => clamp((desired - p.throttle) / 0.85, -1, 1);
  let desiredThrottle = 0.72;
  if (state.ringIndex >= RINGS.length) {
    const frame = world.frame;
    const rx = p.pos.x - frame.centre.x, rz = p.pos.z - frame.centre.z;
    const along = rx * frame.f.x + rz * frame.f.z;
    const across = rx * frame.right.x + rz * frame.right.z;
    // Intercept the centreline, then hold the deck heading. A lateral error is
    // converted into a small heading offset towards the centreline.
    const intercept = clamp(-across * 0.0028, -0.2, 0.2);
    let hdgErr = frame.heading + intercept - p.heading;
    while (hdgErr > Math.PI) hdgErr -= Math.PI * 2;
    while (hdgErr < -Math.PI) hdgErr += Math.PI * 2;
    // Constant-angle glide to a point just above the deck, with a gentle flare.
    const flare = p.pos.y < frame.centre.y + 8 && along > -35;
    const glidePitch = clamp(
      Math.atan2(frame.centre.y - 1 - p.pos.y, Math.max(60, -along + 30)) * 1.08,
      -0.2, 0.05,
    );
    const wanted = flare ? 0 : glidePitch;
    const lever = along > -60 ? 0.4 : along > -260 ? 0.5 : 0.62;
    return {
      pitch: clamp((wanted - p.pitch) * 3.4, -1, 1),
      roll: clamp(hdgErr * 2.4 - p.roll * 0.7, -1, 1),
      rudder: clamp(hdgErr, -1, 1),
      throttle: throttleRate(lever),
    };
  }
  if (Math.abs(headingError) > 0.55) desiredThrottle = 0.58;
  return { pitch, roll, rudder, throttle: throttleRate(desiredThrottle) };
}
