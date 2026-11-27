// HUD v10 plus density pass: the locked 600px top pill, compass strip and side tapes
// stay; the mission card, boxed tape readouts, radar, consumable bars, ring label and
// tower callout ADD real-state context without moving any locked element.

import { DESIGN_H, DESIGN_W, MISSIONS, PLANES, RINGS } from './config.js';
import { forwardFrom, project } from './math3d.js';
import { targetFor } from './world.js';

const CREAM = '245,230,200';
const CORAL = '255,107,74';
const TEAL = '46,196,182';

export function hudButtons() {
  return [
    { id: 'pause', x: 20, y: DESIGN_H - 46, w: 78, h: 26, label: 'PAUSE' },
    { id: 'cam', x: 108, y: DESIGN_H - 46, w: 70, h: 26, label: 'CAM' },
  ];
}

// New panels sit in the empty corners: bars above the buttons, radar above the hints.
const RADAR = { cx: 1132, cy: 600, r: 54, range: 620 };
// y=576 keeps the panel below the 558px tape, with a clear gap above the buttons.
const BARS = { x: 20, y: 576, w: 150, h: 10, gap: 12 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, text, x, y, size = 10, color = `rgba(${CREAM},0.7)`, align = 'center', spacing = '1.4px') {
  ctx.save();
  ctx.font = `600 ${size}px system-ui, Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.letterSpacing = spacing;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function value(ctx, text, x, y, size = 16, color = `rgb(${CREAM})`, align = 'center', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** The exact values printed by the pill, also exposed for functional verification. */
export function hudValues(state, world) {
  const heading = ((state.plane.heading * 180) / Math.PI + 360) % 360;
  const target = targetFor(state, world);
  const distance = Math.round(Math.hypot(
    target.x - state.plane.pos.x,
    target.y - state.plane.pos.y,
    target.z - state.plane.pos.z,
  ));
  return {
    timer: formatTime(state.remaining),
    ring: `${state.ringIndex}/8`,
    heading: `${String(Math.round(heading) % 360).padStart(3, '0')}°`,
    headingDeg: heading,
    next: `${distance}m`,
    nextMetres: distance,
    score: `${Math.round(state.score)}`,
    alt: Math.round(state.plane.pos.y),
    spd: Math.round(state.plane.speed / 0.514444),
    mission: `NUSANTARA SKY RUN — RING ${state.ringIndex}/8`,
    ringLabel: `RING ${state.ringIndex}/8 · ${distance}M`,
    thr: Math.round(state.plane.throttle * 100),
    fuel: Math.round(state.plane.fuel * 100),
    hull: Math.round((1 - state.plane.wingDamage) * 100),
    atc: state.ringIndex >= 8
      ? `TOWER  ${state.plane.planeId.toUpperCase()}  FINAL  ${state.landing.sink.toFixed(1)}M/S SINK  ${distance}M`
      : `TOWER  ${state.plane.planeId.toUpperCase()}  RING ${state.ringIndex}/8  ${distance}M  ${Math.round(state.plane.pos.y)}M`,
  };
}

/** Bearings and ranges of the real remaining gates, relative to the flown heading. */
export function radarBlips(state, world, rc = RADAR) {
  const count = Math.min(4, Math.max(0, world.rings.length - state.ringIndex));
  const blips = [];
  for (let i = 0; i < count; i += 1) {
    const ring = world.rings[state.ringIndex + i];
    const dx = ring.x - state.plane.pos.x;
    const dz = ring.z - state.plane.pos.z;
    const dist = Math.hypot(dx, dz);
    const bearing = Math.atan2(dx, dz) - state.plane.heading;
    const rr = Math.min(rc.r - 9, (dist / rc.range) * (rc.r - 9));
    blips.push({
      index: state.ringIndex + i, dist: Math.round(dist),
      x: rc.cx + Math.sin(bearing) * rr,
      y: rc.cy - Math.cos(bearing) * rr,
      current: i === 0,
    });
  }
  return blips;
}

function topPill(ctx, state, world) {
  const x = (DESIGN_W - 600) / 2;
  const y = 14;
  const w = 600;
  const h = 42;
  ctx.save();
  ctx.fillStyle = 'rgba(14,17,22,0.70)';
  roundRect(ctx, x, y, w, h, 21);
  ctx.fill();
  ctx.strokeStyle = `rgba(${CREAM},0.16)`;
  ctx.lineWidth = 1;
  ctx.stroke();

  const heading = ((state.plane.heading * 180) / Math.PI + 360) % 360;
  const target = targetFor(state, world);
  const dx = target.x - state.plane.pos.x;
  const dy = target.y - state.plane.pos.y;
  const dz = target.z - state.plane.pos.z;
  const distance = Math.round(Math.hypot(dx, dy, dz));
  const groups = [
    { x: 400, label: 'TIMER', text: formatTime(state.remaining), size: 16 },
    { x: 494, label: 'RING', text: `${state.ringIndex}/8`, size: 16, dots: true },
    { x: 640, label: 'HEADING', text: `${String(Math.round(heading) % 360).padStart(3, '0')}°`, size: 28 },
    { x: 786, label: 'NEXT RING', text: `${distance}m`, size: 16 },
    { x: 880, label: 'SCORE', text: `${Math.round(state.score)}`, size: 16 },
  ];
  for (const divider of [447, 567, 713, 833]) {
    ctx.fillStyle = `rgba(${CREAM},0.18)`;
    ctx.fillRect(divider, y + 11, 1, 20);
  }
  for (const g of groups) {
    label(ctx, g.label, g.x, 29);
    value(ctx, g.text, g.x, 48, g.size, `rgb(${CREAM})`);
  }
  // Progress dots sit beside the ring count; passed gates are coral.
  const dotX = 526;
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.arc(dotX + i * 8, 44, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = i < state.ringIndex ? `rgb(${CORAL})` : `rgba(${CREAM},0.28)`;
    ctx.fill();
  }
  ctx.restore();
}

function compassStrip(ctx, state) {
  const cx = DESIGN_W / 2;
  const cy = 77;
  const width = 300;       // about half the 600px top pill
  const pxPerDeg = width / 52;
  const heading = (state.plane.heading * 180) / Math.PI;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - width / 2, 63, width, 34);
  ctx.clip();
  for (let d = -26; d <= 26; d += 3) {
    const abs = Math.round((heading + d + 360) % 360);
    const x = cx + d * pxPerDeg;
    const major = abs % 30 === 0;
    ctx.fillStyle = `rgba(${CREAM},${major ? 0.8 : 0.4})`;
    ctx.fillRect(x, cy - (major ? 8 : 4), 1, major ? 12 : 6);
    if (major && abs % 60 === 0) label(ctx, `${String(abs).padStart(3, '0')}`, x, cy + 15, 9, `rgba(${CREAM},0.9)`, 'center', '0.5px');
  }
  // Current heading is always the centre readout, even between 30-degree ticks.
  ctx.fillStyle = `rgba(${CORAL},0.95)`;
  ctx.fillRect(cx, cy - 7, 1.6, 15);
  label(ctx, `${String(Math.round(heading + 360) % 360).padStart(3, '0')}`, cx, cy + 15, 10, `rgb(${CORAL})`, 'center', '0.5px');
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(cx - 5, 92);
  ctx.lineTo(cx + 5, 92);
  ctx.lineTo(cx, 98);
  ctx.closePath();
  ctx.fillStyle = `rgb(${CORAL})`;
  ctx.fill();
}

function altitudeTape(ctx, state) {
  const x = 46;
  const cy = DESIGN_H / 2;
  const height = DESIGN_H * 0.55;
  const top = cy - height / 2;
  const bottom = cy + height / 2;
  const ppm = 0.78;
  const alt = state.plane.pos.y;
  ctx.save();
  ctx.fillStyle = `rgba(${CREAM},0.34)`;
  ctx.fillRect(x, top, 1, height);
  ctx.beginPath();
  ctx.rect(20, top - 4, 110, height + 8);
  ctx.clip();
  const first = Math.floor((alt - (cy - top) / ppm - 10) / 10) * 10;
  const last = Math.ceil((alt + (bottom - cy) / ppm + 10) / 10) * 10;
  for (let m = first; m <= last; m += 10) {
    const y = cy - (m - alt) * ppm;
    if (y < top - 2 || y > bottom + 2) continue;
    const major = m % 100 === 0;
    ctx.fillStyle = `rgba(${CREAM},${major ? 0.66 : 0.28})`;
    ctx.fillRect(x, y, major ? 13 : 7, 1);
    if (major && m > 0) label(ctx, `${m}`, x + 18, y + 3.4, 10, `rgba(${CREAM},0.78)`, 'left', '0.4px');
  }
  ctx.restore();
  ctx.fillStyle = `rgb(${CORAL})`;
  ctx.fillRect(x - 17, cy, 34, 1.5);
  // Offset clear of the ruler numbers (they end around x+36) so the live value
  // never reads as part of the tape.
  roundRect(ctx, x + 44, cy - 12, 58, 22, 4);
  ctx.fillStyle = 'rgba(14,17,22,0.78)';
  ctx.fill();
  ctx.strokeStyle = `rgba(${CORAL},0.9)`;
  ctx.lineWidth = 1;
  ctx.stroke();
  value(ctx, `${Math.round(alt)}m`, x + 73, cy + 5, 14, `rgb(${CORAL})`);
  label(ctx, 'ALT', x, top - 12, 10, `rgba(${CREAM},0.7)`, 'center');
}

function speedTape(ctx, state) {
  const x = DESIGN_W - 46;
  const cy = DESIGN_H / 2;
  const height = DESIGN_H * 0.55;
  const top = cy - height / 2;
  const bottom = cy + height / 2;
  const kt = state.plane.speed / 0.514444;
  const maxKt = 160;
  const fillTop = bottom - (Math.min(kt, maxKt) / maxKt) * height;
  ctx.save();
  ctx.fillStyle = `rgba(${CREAM},0.34)`;
  ctx.fillRect(x - 1, top, 1, height);
  ctx.fillStyle = `rgba(${TEAL},0.75)`;
  ctx.fillRect(x - 8, fillTop, state.landingShot ? 10 : 7, bottom - fillTop);
  if (state.landingShot) {
    // The close landing camera makes the hard right edge of the SPD fill read
    // as a dark 1 px line. Feather that edge with the same teal, no HUD move.
    const fade = ctx.createLinearGradient(x - 4, 0, x + 8, 0);
    fade.addColorStop(0, `rgba(${TEAL},0.75)`);
    fade.addColorStop(1, `rgba(${TEAL},0)`);
    ctx.fillStyle = fade;
    ctx.fillRect(x - 4, fillTop, 12, bottom - fillTop);
  }
  ctx.beginPath();
  ctx.rect(x - 120, top - 4, 130, height + 8);
  ctx.clip();
  const ppx = height / maxKt;
  for (let k = 0; k <= maxKt; k += 10) {
    const y = bottom - k * ppx;
    const major = k % 50 === 0;
    ctx.fillStyle = `rgba(${CREAM},${major ? 0.66 : 0.28})`;
    ctx.fillRect(x - (major ? 13 : 7), y, major ? 13 : 7, 1);
    if (major) label(ctx, `${k}`, x - 18, y + 3.4, 10, `rgba(${CREAM},0.78)`, 'right', '0.4px');
  }
  ctx.restore();
  ctx.fillStyle = `rgba(${TEAL},0.95)`;
  ctx.fillRect(x - 14, fillTop, 14, 1.5);
  // Same clearance as the ALT box: the readout sits left of the SPD numbers.
  roundRect(ctx, x - 108, fillTop - 11, 58, 22, 4);
  ctx.fillStyle = 'rgba(14,17,22,0.78)';
  ctx.fill();
  ctx.strokeStyle = `rgba(${CORAL},0.9)`;
  ctx.lineWidth = 1;
  ctx.stroke();
  value(ctx, `${Math.round(kt)}kt`, x - 79, fillTop + 5, 14, `rgb(${CORAL})`);
  label(ctx, 'SPD', x, top - 12, 10, `rgba(${CREAM},0.7)`, 'center');
}

/** Screen points of the ring marker and the racing line, from the live camera. */
export function navigationPoints(state, cam, world) {
  if (!cam || state.ringIndex >= 8) return null;
  const ring = world.rings[state.ringIndex];
  const r = project(ring, cam);
  if (!r.visible || r.depth < 2) return null;
  const fwd = forwardFrom(state.plane.heading, state.plane.pitch);
  const nose = project({
    x: state.plane.pos.x + fwd.x * 8,
    y: state.plane.pos.y + fwd.y * 8 + 0.6,
    z: state.plane.pos.z + fwd.z * 8,
  }, cam);
  return { ring, r, nose, diamond: { x: r.x, y: Math.max(0, r.y - 26) } };
}

/** Geometry behind every HUD readout, exposed so the play-test can verify it. */
export function hudGeometry(state, cam, world) {
  const headingDeg = ((state.plane.heading * 180) / Math.PI + 360) % 360;
  const cy = DESIGN_H / 2;
  const height = DESIGN_H * 0.55;
  const kt = state.plane.speed / 0.514444;
  const nav = navigationPoints(state, cam, world);
  return {
    pill: { x: (DESIGN_W - 600) / 2, y: 14, w: 600, h: 42 },
    headingGroupX: 640,
    compass: {
      centreX: DESIGN_W / 2,
      width: 300,
      tick030X: DESIGN_W / 2 + (((30 - headingDeg + 540) % 360) - 180) * (300 / 52),
    },
    alt: { numberY: cy + 5, boxY: cy - 12, tapeTop: cy - height / 2, tapeBottom: cy + height / 2 },
    spd: { numberY: 720 - Math.min(kt, 160) / 160 * height + 5, fillTop: 720 - Math.min(kt, 160) / 160 * height,
      tapeTop: cy - height / 2, tapeBottom: cy + height / 2 },
    nav: nav ? { ringX: nav.r.x, ringY: nav.r.y, diamondX: nav.diamond.x, diamondY: nav.diamond.y,
      noseX: nav.nose.x, noseY: nav.nose.y, visible: nav.nose.visible,
      label: `RING ${state.ringIndex}/8 · ${Math.round(Math.hypot(
        (world.rings[state.ringIndex]?.x ?? 0) - state.plane.pos.x,
        (world.rings[state.ringIndex]?.y ?? 0) - state.plane.pos.y,
        (world.rings[state.ringIndex]?.z ?? 0) - state.plane.pos.z))}M` } : null,
    radar: { ...RADAR, blips: radarBlips(state, world) },
    bars: {
      thr: state.plane.throttle, fuel: state.plane.fuel, hull: 1 - state.plane.wingDamage,
      x: BARS.x, y: BARS.y, w: BARS.w,
    },
    mission: `NUSANTARA SKY RUN — RING ${state.ringIndex}/8`,
    atc: hudValues(state, world).atc,
    cockpitMfd: cockpitReadouts(state, world),
  };
}

function ringNavigation(ctx, state, cam, world) {
  const points = navigationPoints(state, cam, world);
  if (!points) return;
  const { ring, r, nose, diamond } = points;
  ctx.save();
  if (nose.visible) {
    ctx.setLineDash([3, 7]);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = `rgba(${CREAM},0.62)`;
    ctx.beginPath();
    ctx.moveTo(nose.x, nose.y);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const dy = diamond.y;
  ctx.beginPath();
  ctx.moveTo(r.x, dy - 8);
  ctx.lineTo(r.x + 7, dy);
  ctx.lineTo(r.x, dy + 8);
  ctx.lineTo(r.x - 7, dy);
  ctx.closePath();
  ctx.fillStyle = 'rgba(14,17,22,0.55)';
  ctx.fill();
  ctx.strokeStyle = `rgb(${CORAL})`;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Numbered gate tag: the active gate's real index and live range, on a dark chip.
  const tagY = Math.max(112, diamond.y - 44);
  const tag = `RING ${state.ringIndex}/8 · ${Math.round(Math.hypot(
    ring.x - state.plane.pos.x, ring.y - state.plane.pos.y, ring.z - state.plane.pos.z))}M`;
  ctx.font = '700 11px ui-monospace, Menlo, Consolas, monospace';
  const tw = ctx.measureText(tag).width + 14;
  roundRect(ctx, r.x - tw / 2, tagY - 13, tw, 18, 4);
  ctx.fillStyle = 'rgba(14,17,22,0.80)';
  ctx.fill();
  ctx.strokeStyle = `rgba(${CORAL},0.62)`;
  ctx.lineWidth = 1;
  ctx.stroke();
  value(ctx, tag, r.x, tagY, 11, `rgb(${CREAM})`);
  ctx.restore();
}

/** Mission card under the pill: the real ring index, not a decorative label. */
function missionCard(ctx, state, world) {
  const text = hudValues(state, world).mission;
  roundRect(ctx, 430, 104, 420, 26, 6);
  ctx.fillStyle = 'rgba(14,17,22,0.66)';
  ctx.fill();
  ctx.strokeStyle = `rgba(${CREAM},0.22)`;
  ctx.lineWidth = 1;
  ctx.stroke();
  label(ctx, text, 640, 121, 11, `rgba(${CREAM},0.92)`, 'center', '1.1px');
}

/** Round radar: blips are projected from the real remaining gate bearings. */
function radar(ctx, state, world, rc = RADAR) {
  const { cx, cy, r, range } = rc;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(14,17,22,0.72)';
  ctx.fill();
  ctx.strokeStyle = `rgba(${CREAM},0.42)`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  for (const f of [0.36, 0.7]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * f, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${CREAM},0.16)`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 5); ctx.lineTo(cx, cy + r - 5);
  ctx.moveTo(cx - r + 5, cy); ctx.lineTo(cx + r - 5, cy);
  ctx.strokeStyle = `rgba(${CREAM},0.14)`;
  ctx.stroke();
  // Aircraft pointer always at the centre, nose up: the world turns around us.
  ctx.beginPath();
  ctx.moveTo(cx, cy - 7); ctx.lineTo(cx + 5, cy + 6); ctx.lineTo(cx, cy + 3); ctx.lineTo(cx - 5, cy + 6);
  ctx.closePath();
  ctx.fillStyle = `rgb(${CREAM})`;
  ctx.fill();
  for (const blip of radarBlips(state, world, rc)) {
    ctx.beginPath();
    ctx.arc(blip.x, blip.y, blip.current ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = blip.current ? `rgb(${CORAL})` : `rgba(${CREAM},0.68)`;
    ctx.fill();
    if (blip.current) {
      label(ctx, `${blip.index + 1}`, blip.x + 8, blip.y + 4, 9, `rgb(${CORAL})`, 'left', '0.2px');
    }
  }
  label(ctx, `RDR ${range}M`, cx, cy - r - 8, 10, `rgba(${CREAM},0.82)`, 'center', '1px');
  ctx.restore();
}

/** THR / FUEL / HULL: live lever, tank and damage state on one compact stack. */
function consumableBars(ctx, state) {
  const rows = [
    ['THR', state.plane.throttle, `rgb(${TEAL})`],
    ['FUEL', state.plane.fuel, `rgb(${CREAM})`],
    ['HULL', 1 - state.plane.wingDamage, state.plane.wingDamage > 0 ? `rgb(${CORAL})` : `rgb(${CREAM})`],
  ];
  ctx.save();
  roundRect(ctx, BARS.x - 4, BARS.y - 14, BARS.w + 8, 3 * (BARS.h + BARS.gap) + 10, 6);
  ctx.fillStyle = 'rgba(14,17,22,0.62)';
  ctx.fill();
  rows.forEach(([name, frac, color], i) => {
    const y = BARS.y + i * (BARS.h + BARS.gap);
    label(ctx, name, BARS.x + 2, y + BARS.h - 1, 9, `rgba(${CREAM},0.78)`, 'left', '0.8px');
    ctx.fillStyle = `rgba(${CREAM},0.16)`;
    ctx.fillRect(BARS.x + 42, y, 88, BARS.h);
    ctx.fillStyle = color;
    ctx.fillRect(BARS.x + 42, y, 88 * Math.max(0, Math.min(1, frac)), BARS.h);
    value(ctx, `${Math.round(frac * 100)}%`, BARS.x + BARS.w, y + BARS.h - 1, 11, color, 'right');
  });
  ctx.restore();
}

/** One tower callout, always derived from the flown state. */
function towerLine(ctx, state, world) {
  const cockpit = state.cameraMode === 'cockpit';
  const y = cockpit ? 146 : DESIGN_H - 12;
  const text = hudValues(state, world).atc;
  roundRect(ctx, 640 - 230, y - 13, 460, 18, 5);
  ctx.fillStyle = 'rgba(14,17,22,0.64)';
  ctx.fill();
  label(ctx, text, 640, y, 9.5, `rgba(${CREAM},0.9)`, 'center', '0.6px');
}

function buttons(ctx, state, options) {
  for (const b of hudButtons()) {
    const active = (b.id === 'pause' && state.paused) || (b.id === 'cam' && state.cameraMode === 'cockpit');
    ctx.fillStyle = active ? `rgba(${CORAL},0.26)` : 'rgba(14,17,22,0.62)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 5);
    ctx.fill();
    ctx.strokeStyle = active ? `rgb(${CORAL})` : `rgba(${CREAM},0.35)`;
    ctx.lineWidth = 1;
    ctx.stroke();
    label(ctx, b.label, b.x + b.w / 2, b.y + 17, 10, `rgba(${CREAM},0.92)`, 'center', '0.8px');
  }
  if (state.cameraMode === 'cockpit') {
    // One dim line under the attitude ball. It is short enough to stay clear of
    // every gauge circle and the throttle quadrant, and it sits below the ball.
    label(ctx, 'W/S PITCH  A/D ROLL  SHIFT THR  C CAM  P PAUSE  R RESET',
      DESIGN_W / 2, DESIGN_H - 13, 9.5, `rgba(${CREAM},0.60)`, 'center', '0.3px');
    return;
  }
  // Short lines and a 32 px right margin: every glyph stays inside 1280x720.
  const hints = [
    'W/S PITCH  A/D ROLL  Q/E RUDDER',
    'SHIFT THROTTLE  C CAM  P PAUSE  R RESET',
    'M MOUSE  N SOUND  H HANGAR',
  ];
  hints.forEach((line, i) => label(ctx, line, DESIGN_W - 32, DESIGN_H - 52 + i * 16, 9.5, `rgba(${CREAM},${0.68 - i * 0.08})`, 'right', '0.4px'));
}

function gauge(ctx, cx, cy, r, title, reading, needle, color) {
  ctx.save();
  // Dark dial face and a quiet outer bezel keep the cream markings legible
  // against the instrument panel without moving the gauge or changing a value.
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,13,18,0.62)';
  ctx.fill();
  ctx.strokeStyle = `rgba(${CREAM},0.14)`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
  ctx.strokeStyle = `rgba(${CORAL},0.24)`;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, Math.PI * 0.78, Math.PI * 2.22);
  ctx.strokeStyle = `rgba(${CREAM},0.52)`;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * 0.78 + (i * Math.PI * 1.44) / 10;
    const inner = r - (i % 5 === 0 ? 13 : 9);
    const outer = r - 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.strokeStyle = `rgba(${CREAM},${i % 5 === 0 ? 0.78 : 0.42})`;
    ctx.lineWidth = i % 5 === 0 ? 1.6 : 1;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * r * 0.78, cy + Math.sin(needle) * r * 0.78);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = `rgb(${CORAL})`;
  ctx.fill();
  ctx.restore();
  label(ctx, title, cx, cy - 16, 9, `rgba(${CREAM},0.7)`, 'center', '1px');
  value(ctx, reading, cx, cy + 25, 15, `rgb(${CREAM})`);
}

/** Dark windscreen framing, cockpit only. It stops above the gauges and outside
 *  the tapes, pill and compass, so it never hides a readout or the course ahead. */
function cockpitFrame(ctx) {
  ctx.save();
  const top = 122;
  const bottom = 497;
  for (const x of [170, 1098]) {
    // Slim, dark-but-not-black pillars: the old 11 px near-black bars were too
    // heavy; 6 px at lower alpha keeps the framing without masking the view.
    const grad = ctx.createLinearGradient(x, 0, x + 6, 0);
    grad.addColorStop(0, 'rgba(28,36,44,0.44)');
    grad.addColorStop(1, 'rgba(28,36,44,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, top, 6, bottom - top);
    ctx.fillStyle = `rgba(${CREAM},0.07)`;
    ctx.fillRect(x + 6, top, 1, bottom - top);
  }
  // Glare shield: a low brow that follows the panel curve, below the ring,
  // volcano and islands and above the gauge faces.
  ctx.beginPath();
  ctx.moveTo(180, 532);
  ctx.quadraticCurveTo(DESIGN_W / 2, 490, 1100, 532);
  ctx.lineTo(1100, 555);
  ctx.quadraticCurveTo(DESIGN_W / 2, 515, 180, 555);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10,13,18,0.66)';
  ctx.fill();
  ctx.strokeStyle = `rgba(${CORAL},0.14)`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** Live ENG / ILS numbers shared by the cockpit MFD and its verification hook. */
export function cockpitReadouts(state, world) {
  const frame = world.frame;
  const rx = state.plane.pos.x - frame.centre.x;
  const rz = state.plane.pos.z - frame.centre.z;
  const along = rx * frame.f.x + rz * frame.f.z;
  const across = rx * frame.right.x + rz * frame.right.z;
  const glideslope = (state.plane.pos.y - frame.centre.y) - Math.max(0, along) * 0.12;
  const thr = state.plane.throttle;
  return {
    thr: Math.round(thr * 100),
    fuel: Math.round(state.plane.fuel * 100),
    rpm: Math.round(2200 + thr * 3400),
    egt: Math.round(420 + thr * 260),
    gs: glideslope.toFixed(1),
    loc: across.toFixed(1),
    papi: glideslope > 1 ? 'RRRR' : glideslope < -1 ? 'WWWW' : 'RRWW',
  };
}

/** Compact MFD plus silhouettes: every number comes from the flown state. */
function cockpitInstruments(ctx, state, world) {
  const r = cockpitReadouts(state, world);
  ctx.save();
  roundRect(ctx, 712, 490, 250, 72, 7);
  ctx.fillStyle = 'rgba(9,13,18,0.92)';
  ctx.fill();
  ctx.strokeStyle = `rgba(${CORAL},0.42)`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  label(ctx, 'MFD  ENG / ILS', 837, 505, 9, `rgba(${CREAM},0.68)`, 'center', '1px');
  label(ctx, `THR ${String(r.thr).padStart(3, ' ')}%`, 724, 521, 11, `rgb(${TEAL})`, 'left', '0.6px');
  label(ctx, `FUEL ${String(r.fuel).padStart(3, ' ')}%`, 724, 537, 11, `rgb(${CREAM})`, 'left', '0.6px');
  label(ctx, `RPM ${r.rpm}`, 848, 521, 11, `rgb(${CREAM})`, 'left', '0.6px');
  label(ctx, `EGT ${r.egt}C`, 848, 537, 11, `rgb(${CORAL})`, 'left', '0.6px');
  label(ctx, `ILS GS ${r.gs}M  LOC ${r.loc}M  PAPI ${r.papi}`, 837, 553, 9, `rgba(${CREAM},0.86)`, 'center', '0.4px');
  ctx.restore();
  // A yoke at each side of the panel and a throttle lever: silhouettes only,
  // drawn below the bars and radar so they hide no readout.
  for (const x of [92, 1188]) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245,230,200,0.34)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, 682, 38, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 32, 682); ctx.lineTo(x + 32, 682);
    ctx.moveTo(x, 662); ctx.lineTo(x, 700);
    ctx.stroke();
    ctx.fillStyle = `rgba(${CORAL},0.55)`;
    ctx.beginPath();
    ctx.arc(x, 682, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const leverX = 300;
  ctx.save();
  ctx.strokeStyle = 'rgba(245,230,200,0.4)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(leverX, 714);
  ctx.lineTo(leverX + 16 - state.plane.throttle * 22, 682);
  ctx.stroke();
  ctx.fillStyle = `rgb(${CORAL})`;
  ctx.beginPath();
  ctx.arc(leverX + 16 - state.plane.throttle * 22, 682, 7, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, 'THR', leverX, 700, 8, `rgba(${CREAM},0.5)`, 'center', '0.6px');
  ctx.restore();
}

function cockpitPanel(ctx, state, world) {
  const y = DESIGN_H * 0.73;
  const grad = ctx.createLinearGradient(0, y - 24, 0, DESIGN_H);
  grad.addColorStop(0, 'rgba(14,17,22,0.55)');
  grad.addColorStop(0.25, 'rgba(14,17,22,0.93)');
  grad.addColorStop(1, '#0A0D12');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, y + 32);
  ctx.quadraticCurveTo(DESIGN_W / 2, y - 34, DESIGN_W, y + 32);
  ctx.lineTo(DESIGN_W, DESIGN_H);
  ctx.lineTo(0, DESIGN_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = `rgba(${CREAM},0.28)`;
  ctx.lineWidth = 2;
  ctx.stroke();
  cockpitFrame(ctx);
  const kt = state.plane.speed / 0.514444;
  gauge(ctx, 250, DESIGN_H - 86, 58, 'ALT', `${Math.round(state.plane.pos.y)}m`,
    -2.4 + (state.plane.pos.y % 500) / 500 * 4.8, `rgb(${CORAL})`);
  gauge(ctx, 1030, DESIGN_H - 86, 58, 'SPD', `${Math.round(kt)}kt`,
    -2.4 + Math.min(kt, 160) / 160 * 4.8, `rgb(${TEAL})`);
  // Attitude indicator: lit horizon ball with bank marks.
  const hx = 640, hy = DESIGN_H - 96;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, 66, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#174A5A';
  ctx.fillRect(hx - 70, hy - 70, 140, 140);
  ctx.translate(hx, hy);
  ctx.rotate(state.plane.roll);
  ctx.fillStyle = '#D9A46E';
  ctx.fillRect(-90, -2 + state.plane.pitch * 110, 180, 95);
  ctx.strokeStyle = `rgb(${CREAM})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-60, state.plane.pitch * 110);
  ctx.lineTo(60, state.plane.pitch * 110);
  ctx.stroke();
  // Bank ladder inside the ball: clear ticks on the horizon, not new colours.
  ctx.strokeStyle = `rgba(${CREAM},0.55)`;
  ctx.lineWidth = 1;
  for (const bx of [-40, -20, 20, 40]) {
    ctx.beginPath();
    ctx.moveTo(bx, state.plane.pitch * 110 - 5);
    ctx.lineTo(bx, state.plane.pitch * 110 + 5);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(hx, hy, 69, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${CORAL},0.28)`;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx, hy, 66, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${CREAM},0.8)`;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const deg of [-60, -30, 0, 30, 60]) {
    const a = -Math.PI / 2 + (deg * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(a) * 71, hy + Math.sin(a) * 71);
    ctx.lineTo(hx + Math.cos(a) * (deg === 0 ? 77 : 75), hy + Math.sin(a) * (deg === 0 ? 77 : 75));
    ctx.strokeStyle = `rgba(${CREAM},${deg === 0 ? 0.8 : 0.5})`;
    ctx.lineWidth = deg === 0 ? 1.6 : 1;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 10, hy);
  ctx.moveTo(hx + 10, hy); ctx.lineTo(hx + 30, hy);
  ctx.strokeStyle = `rgb(${CORAL})`;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx, hy, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = `rgb(${CREAM})`;
  ctx.fill();
  // The old ATTITUDE caption is replaced by the single dim hint row drawn in
  // buttons(): it used to sit in the only clear strip under the ball.
  // Throttle quadrant and heading tape.
  const th = Math.round(state.plane.throttle * 100);
  ctx.fillStyle = 'rgba(14,17,22,0.9)';
  roundRect(ctx, 400, DESIGN_H - 84, 110, 52, 6);
  ctx.fill();
  ctx.strokeStyle = `rgba(${CREAM},0.3)`;
  ctx.stroke();
  roundRect(ctx, 403, DESIGN_H - 81, 104, 46, 5);
  ctx.strokeStyle = `rgba(${CORAL},0.28)`;
  ctx.lineWidth = 1;
  ctx.stroke();
  label(ctx, 'THR', 455, DESIGN_H - 65, 9, `rgba(${CREAM},0.7)`, 'center', '1px');
  value(ctx, `${th}%`, 455, DESIGN_H - 43, 15, `rgb(${TEAL})`);
  label(ctx, `HDG ${String(Math.round((state.plane.heading * 180 / Math.PI + 360) % 360)).padStart(3, '0')}`,
    830, DESIGN_H - 46, 12, `rgb(${CREAM})`, 'center', '1px');
  cockpitInstruments(ctx, state, world);
}

function landingGuide(ctx, state, world) {
  if (state.ringIndex < 8) return;
  const frame = world.frame;
  const p = state.plane.pos;
  const rx = p.x - frame.centre.x, rz = p.z - frame.centre.z;
  const along = rx * frame.f.x + rz * frame.f.z;
  const across = rx * frame.right.x + rz * frame.right.z;
  const glideslope = (p.y - frame.centre.y) - Math.max(0, along) * 0.12;
  const cx = DESIGN_W / 2;
  const cy = DESIGN_H * 0.60;
  ctx.save();
  ctx.strokeStyle = `rgba(${CREAM},0.5)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 70, cy); ctx.lineTo(cx + 70, cy);
  ctx.moveTo(cx, cy - 50); ctx.lineTo(cx, cy + 50);
  ctx.stroke();
  // Localiser and glideslope needles: teal when on slope, coral when off.
  const locX = cx + Math.max(-68, Math.min(68, across * 2.2));
  const gsY = cy - Math.max(-45, Math.min(45, glideslope * 1.5));
  ctx.fillStyle = Math.abs(across) < 5 ? `rgb(${TEAL})` : `rgb(${CORAL})`;
  ctx.fillRect(locX - 2, cy - 8, 4, 16);
  ctx.fillStyle = Math.abs(glideslope) < 5 ? `rgb(${TEAL})` : `rgb(${CORAL})`;
  ctx.fillRect(cx - 8, gsY - 2, 16, 4);
  label(ctx, 'ILS', cx, cy - 62, 10, `rgba(${CREAM},0.8)`, 'center', '1.5px');
  if (state.landing.armed && p.y < frame.centre.y + 18 && along > -45) {
    const pulse = 0.82 + 0.18 * Math.sin(state.step * 0.16);
    ctx.globalAlpha = pulse;
    // One dark chip now backs both lines: the old 34px box stopped above the
    // sink cue, so HOLD SINK washed out where the arch and palms crossed it.
    roundRect(ctx, cx - 88, cy - 122, 176, 50, 7);
    ctx.fillStyle = 'rgba(14,17,22,0.88)';
    ctx.fill();
    ctx.strokeStyle = `rgba(${CORAL},0.55)`;
    ctx.lineWidth = 1;
    ctx.stroke();
    label(ctx, 'FLARE', cx, cy - 100, 26, `rgb(${CORAL})`, 'center', '2px');
    label(ctx, 'HOLD SINK 2–5 M/S', cx, cy - 78, 11, `rgb(${CREAM})`, 'center', '1px');
  }
  ctx.restore();
}

function overlay(ctx, state, options) {
  let title = '';
  let sub = '';
  if (state.paused) {
    title = 'PAUSED';
    sub = 'PRESS P TO RESUME';
  } else if (state.phase === 'crashed') {
    title = 'WING STRIKE';
    sub = 'RESPAWNING AT LAST RING';
  } else if (state.phase === 'done' && state.result) {
    title = state.result.grade;
    sub = state.result.text;
  } else if (state.time < 3.5 && !options.shot) {
    title = 'NUSANTARA SKY RUN';
    sub = 'FLY THROUGH 8 RINGS, THEN LAND ON THE CARRIER';
  }
  if (title) {
    ctx.save();
    ctx.fillStyle = 'rgba(14,17,22,0.52)';
    roundRect(ctx, DESIGN_W / 2 - 270, 280, 540, 112, 12);
    ctx.fill();
    label(ctx, title, DESIGN_W / 2, 326, 28, `rgb(${CREAM})`, 'center', '2px');
    label(ctx, sub, DESIGN_W / 2, 356, 11, `rgba(${CREAM},0.85)`, 'center', '1.3px');
    if (state.phase === 'done') label(ctx, 'R TO FLY AGAIN', DESIGN_W / 2, 378, 10, `rgb(${CORAL})`, 'center', '1.5px');
    ctx.restore();
  }
  if (options.hangarOpen) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,13,18,0.86)';
    roundRect(ctx, 220, 130, 840, 470, 16);
    ctx.fill();
    label(ctx, 'HANGAR', 640, 174, 26, `rgb(${CREAM})`, 'center', '3px');
    PLANES.forEach((plane, i) => {
      const x = 268 + i * 268;
      ctx.fillStyle = i === options.planeIndex ? `rgba(${CORAL},0.22)` : 'rgba(245,230,200,0.06)';
      roundRect(ctx, x, 198, 248, 178, 10);
      ctx.fill();
      label(ctx, `${i + 1}  ${plane.name}`, x + 16, 228, 15, `rgb(${CREAM})`, 'left', '1px');
      label(ctx, plane.kind, x + 16, 250, 10, `rgba(${CREAM},0.7)`, 'left', '1px');
      const lines = [
        `SPEED  ${plane.minKt}–${plane.maxKt} KT`,
        `ROLL   ${plane.rollRate.toFixed(2)} RAD/S`,
        `TURN   ${plane.turnRate.toFixed(2)} RAD/S`,
        `ASSIST ${(plane.assist * 100).toFixed(0)}%`,
        `STALL  ${plane.stallKt} KT`,
      ];
      lines.forEach((line, k) => label(ctx, line, x + 16, 278 + k * 19, 10, `rgba(${CREAM},0.82)`, 'left', '0.5px'));
    });
    label(ctx, '4 / 5 / 6 PAINT     7 / 8 / 9 MISSION     ENTER TO FLY', 640, 414, 12, `rgba(${CREAM},0.85)`, 'center', '1px');
    const paint = ['IVORY', 'TEAL', 'SUNSET'][options.paintIndex] ?? 'IVORY';
    const mission = MISSIONS[options.missionIndex] ?? MISSIONS[0];
    label(ctx, `PAINT: ${paint}     MISSION: ${mission.name}`, 640, 448, 13, `rgb(${CORAL})`, 'center', '1px');
    label(ctx, mission.goal, 640, 480, 10, `rgba(${CREAM},0.75)`, 'center', '0.8px');
    label(ctx, 'H TO CLOSE', 640, 566, 10, `rgba(${CREAM},0.6)`, 'center', '1px');
    ctx.restore();
  }
}

export function drawHUD(ctx, state, world, cam, options = {}) {
  topPill(ctx, state, world);
  compassStrip(ctx, state);
  missionCard(ctx, state, world);
  altitudeTape(ctx, state);
  speedTape(ctx, state);
  ringNavigation(ctx, state, cam, world);
  if (state.cameraMode === 'cockpit') cockpitPanel(ctx, state, world);
  // The panel is opaque: draw the density readouts after it so they stay live in
  // every camera. In cockpit the radar shifts right, clear of the SPD gauge.
  consumableBars(ctx, state);
  radar(ctx, state, world, state.cameraMode === 'cockpit' ? { ...RADAR, cx: 1160, cy: 594 } : RADAR);
  if (state.ringIndex >= 8 && state.phase !== 'done') landingGuide(ctx, state, world);
  buttons(ctx, state, options);
  towerLine(ctx, state, world);
  overlay(ctx, state, options);
  if (state.effects.ringFlash > 0) {
    ctx.save();
    ctx.globalAlpha = state.effects.ringFlash * 0.9;
    label(ctx, `+${state.combo > 0 ? 250 + state.combo * 45 : 0}`, DESIGN_W / 2, 178, 14, `rgb(${CORAL})`, 'center', '1px');
    ctx.restore();
  }
}
