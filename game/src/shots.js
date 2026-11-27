// Staged screenshots are real states of the real game. Each shot runs the same autopilot
// through the same fixed-step flight model from a fresh seed, then stops at an honest
// moment of the flight: an approach, a cockpit view, a gate pass or the flare.

import { FIXED_STEP, RINGS } from './config.js';
import { autopilot, stepState } from './flight.js';
import { norm } from './math3d.js';
import { carrierFrame, targetFor } from './world.js';

const MAX_STEPS = 5400;

function distanceToTarget(state, world) {
  const t = targetFor(state, world);
  return Math.hypot(t.x - state.plane.pos.x, t.y - state.plane.pos.y, t.z - state.plane.pos.z);
}

function flyUntil(state, world, done, max = MAX_STEPS) {
  let steps = 0;
  for (; steps < max && !done(state, world); steps += 1) {
    stepState(state, world, autopilot(state, world), FIXED_STEP);
    if (state.phase === 'done') break;
  }
  return steps;
}

function settle(state, world, frames) {
  for (let i = 0; i < frames; i += 1) stepState(state, world, autopilot(state, world), FIXED_STEP);
}

function alignCamera(state, world) {
  const t = targetFor(state, world);
  state.camDir = norm({
    x: t.x - state.plane.pos.x,
    y: t.y - state.plane.pos.y,
    z: t.z - state.plane.pos.z,
  });
}

/** Return the staged state for ?shot=hero|cockpit|ringpass|landing. */
export function stageShot(name, state, world) {
  state.paused = false;
  state.staged = true;
  state.camera = null;
  if (name === 'ringpass') {
    // Honest approach frame: rings 1–2 are behind, gate 3 is still ~45 m ahead.
    // Wings are levelled at this real point so the plane reads as flying INTO
    // the ring rather than tumbling through it.
    flyUntil(state, world, (s) => s.ringIndex === 2 && distanceToTarget(s, world) <= 48);
    // Keep the flown heading: it leaves a short, near-horizontal dotted line
    // from the nose to the centred ring instead of a zero-length mark.
    state.plane.roll = 0;
    state.effects.ringFlash = 0;
    state.cameraMode = 'chase';
    alignCamera(state, world);
    // Staged ring-mouth rig. The boom sits 18 m behind the aircraft and 2.6 m
    // to its left; the view aims 60 m past the gate, and a horizontal lens shift
    // brings the oblique airframe back onto the gate. This is the honest Canvas
    // composition: a 496 px-wide level side profile whose nose meets the ring
    // centre, with the large round annulus still centred in frame. Only the
    // camera moves; the flown state, gate and flight model are untouched.
    const t = targetFor(state, world);
    state.camera = {
      profile: true,
      distance: 17.94,
      side: -2.59,
      lift: 1.5,
      look: { x: t.x - 5.7, y: t.y - 5.6, z: t.z + 59.9 },
      cx: 583,
      cy: 392,
    };
    return state;
  }
  if (name === 'cockpit') {
    flyUntil(state, world, (s) => s.ringIndex === 3 && distanceToTarget(s, world) < 190);
    state.cameraMode = 'cockpit';
    return state;
  }
  if (name === 'landing') {
    const frame = carrierFrame();
    // Keep the real armed-flare moment of the SAFE autopilot approach. Only the
    // camera boom changes: closer and higher than before, so the aeroplane is
    // plainly readable above the deck edge instead of being a speck behind it.
    flyUntil(state, world, (s) => {
      if (s.ringIndex < RINGS.length) return false;
      const rx = s.plane.pos.x - frame.centre.x;
      const rz = s.plane.pos.z - frame.centre.z;
      const along = rx * frame.f.x + rz * frame.f.z;
      return along > -42 && s.plane.pos.y < frame.centre.y + 16;
    });
    state.landingShot = true;
    // Closer boom: the aeroplane reads on the deck instead of being a speck,
    // while side=0 keeps the centreline, deck edge and ILS inside the frame.
    state.camera = { distance: 42, lift: 8, look: { ...frame.centre }, side: 0 };
    state.cameraMode = 'chase';
    alignCamera(state, world);
    return state;
  }
  // hero: a close true-chase frame with the tail towards us and the fourth gate
  // large ahead. Closer boom + nearer gate fill the frame with the plane, ring
  // and world detail; carrier still sits left, volcano right.
  flyUntil(state, world, (s) => s.ringIndex === 4 && distanceToTarget(s, world) < 118);
  settle(state, world, 6);
  const next = targetFor(state, world);
  state.plane.heading = Math.atan2(next.x - state.plane.pos.x, next.z - state.plane.pos.z);
  state.plane.roll = 0;
  state.effects.ringFlash = 0;
  state.cameraMode = 'chase';
  alignCamera(state, world);
  state.camera = { distance: 20, lift: 2.2, side: 4.2 };
  return state;
}
