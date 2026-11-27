// Boot, fixed-step loop and the small debug surface used by the play-test harness.
// The game starts already airborne and lined up on ring one: no menu maze.

import { DESIGN_H, DESIGN_W, FIXED_STEP, MISSIONS, PAINTS, PLANES } from './config.js';
import { createAudio } from './audio.js';
import { autopilot, crash, createState, stepState } from './flight.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { project } from './math3d.js';
import { stageShot } from './shots.js';
import { hudButtons, hudGeometry, hudValues } from './hud.js';
import { buildWorld } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '20261126', 10) || 20261126;
const world = buildWorld(seed);
const renderer = createRenderer(canvas);

const setup = { planeIndex: 0, paintIndex: 0, missionIndex: 0, hangarOpen: false };
function freshState() {
  return createState({
    planeId: PLANES[setup.planeIndex].id,
    paint: PAINTS[setup.paintIndex].id,
    missionId: MISSIONS[setup.missionIndex].id,
  });
}
let state = freshState();
let overrideControls = null;
let frozen = false;
const audio = createAudio();

function consumeEvents() {
  for (const event of state.events) {
    if (event.type === 'ring') audio.ring();
    else if (event.type === 'landing') audio.landing();
    else if (event.type === 'crash') audio.crash();
  }
  state.events.length = 0;
}

function restart() {
  state = freshState();
  audio.update(state.plane.speed / 0.514444, state.plane.throttle);
}

const input = createInput(canvas, {
  pause: () => { state.paused = !state.paused; },
  camera: () => { state.cameraMode = state.cameraMode === 'chase' ? 'cockpit' : 'chase'; },
  restart,
  hangar: () => { setup.hangarOpen = !setup.hangarOpen; },
  mute: () => audio.toggleMute(),
  confirm: () => {
    if (setup.hangarOpen) { setup.hangarOpen = false; restart(); }
    else if (state.phase === 'done') restart();
  },
  selectPlane: (i) => {
    if (!setup.hangarOpen) return;
    setup.planeIndex = i % PLANES.length;
    restart();
  },
  selectPaint: (i) => {
    if (!setup.hangarOpen) return;
    setup.paintIndex = i % PAINTS.length;
    state.paint = PAINTS[setup.paintIndex].id;
  },
  selectMission: (i) => {
    if (!setup.hangarOpen) return;
    setup.missionIndex = i % MISSIONS.length;
    restart();
  },
});

window.addEventListener('keydown', () => { audio.start(); audio.resume(); });
window.addEventListener('pointerdown', () => { audio.start(); audio.resume(); });

let lastCamera = null;
function paint() {
  const values = hudValues(state, world);
  lastCamera = renderer.draw(state, world, {
    input, mouseSteer: input.mouseSteer, muted: audio.muted,
    hangarOpen: setup.hangarOpen, planeIndex: setup.planeIndex,
    paintIndex: setup.paintIndex, missionIndex: setup.missionIndex,
    shot: Boolean(shotName),
  });
  status.textContent = `Altitude ${values.alt} metres, speed ${values.spd} knots, heading ${values.heading}, ring ${values.ring}, ${values.timer} remaining, score ${values.score}`;
}

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * DESIGN_W;
  const y = ((event.clientY - rect.top) / rect.height) * DESIGN_H;
  for (const button of hudButtons()) {
    if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) {
      if (button.id === 'pause') state.paused = !state.paused;
      else state.cameraMode = state.cameraMode === 'chase' ? 'cockpit' : 'chase';
      return;
    }
  }
});

function resize() {
  renderer.resize(Math.max(480, window.innerWidth), Math.max(480, window.innerHeight));
  paint();
}
window.addEventListener('resize', resize);
resize();

if (shotName) {
  state = stageShot(shotName, state, world);
  paint();
  window.__SHOT_READY__ = true;
} else {
  let previous = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.12, (now - previous) / 1000);
    previous = now;
    accumulator += elapsed;
    if (frozen) accumulator = 0;
    while (accumulator >= FIXED_STEP && !frozen) {
      stepState(state, world, overrideControls ?? input.controls(), FIXED_STEP);
      consumeEvents();
      accumulator -= FIXED_STEP;
    }
    audio.update(state.plane.speed / 0.514444, state.plane.throttle);
    paint();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// The same state and readouts the renderer uses, exposed for deterministic play-tests.
window.__game = {
  world,
  get state() { return state; },
  get setup() { return setup; },
  project(x, y, z) {
    if (!lastCamera) return null;
    return project({ x, y, z }, lastCamera);
  },
  geometry() { return hudGeometry(state, lastCamera, world); },
  renderStats() { return renderer.stats; },
  forceCrash(why = 'TEST STRIKE') { crash(state, why); paint(); return this.snapshot(); },
  snapshot() {
    const values = hudValues(state, world);
    return {
      ...values,
      phase: state.phase, paused: state.paused, cameraMode: state.cameraMode,
      ringIndex: state.ringIndex, score: Math.round(state.score), combo: state.combo,
      remaining: state.remaining, time: state.time, step: state.step,
      pos: { ...state.plane.pos }, heading: state.plane.heading,
      pitch: state.plane.pitch, roll: state.plane.roll,
      speedKt: state.plane.speed / 0.514444, throttle: state.plane.throttle,
      planeId: state.plane.planeId, paint: state.paint, mission: state.mission.id,
      landing: { ...state.landing }, effects: { ...state.effects },
      crashCount: state.crashCount, best: state.best,
    };
  },
  advance(frames = 1, controls = null) {
    for (let i = 0; i < frames; i += 1) stepState(state, world, controls ?? overrideControls ?? input.controls(), FIXED_STEP);
    consumeEvents();
    paint();
    return this.snapshot();
  },
  auto(frames = 1) {
    for (let i = 0; i < frames; i += 1) stepState(state, world, autopilot(state, world), FIXED_STEP);
    consumeEvents();
    paint();
    return this.snapshot();
  },
  freeze(value = true) { frozen = Boolean(value); },
  setControls(controls) { overrideControls = controls; },
  clearControls() { overrideControls = null; },
  setCamera(mode) { state.cameraMode = mode; paint(); },
  setPaused(value) { state.paused = Boolean(value); paint(); },
  restart,
  stage(name) { state = stageShot(name, state, world); paint(); return this.snapshot(); },
  toggleHangar() { setup.hangarOpen = !setup.hangarOpen; paint(); },
  selectPlane(i) { setup.planeIndex = i % PLANES.length; restart(); paint(); },
  selectPaint(i) { setup.paintIndex = i % PAINTS.length; state.paint = PAINTS[setup.paintIndex].id; paint(); },
  selectMission(i) { setup.missionIndex = i % MISSIONS.length; restart(); paint(); },
};
