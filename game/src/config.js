// Shared design constants: the 1280x720 HUD grid, the palette, the eight-ring course,
// the carrier and the three genuinely different aeroplanes. No asset is loaded from disk.

export const DESIGN_W = 1280;
export const DESIGN_H = 720;
export const FIXED_STEP = 1 / 60;
export const RUN_SECONDS = 90;
export const KT = 0.514444; // knots -> metres per second
export const SEA_LEVEL = 0;

export const COLOR = {
  cream: '#F5E6C8',
  coral: '#FF6B4A',
  teal: '#2EC4B6',
  pill: '#0E1116',
  sand: '#E8D5A8',
  white: '#F7F1E2',
  deepTeal: '#0D5C65',
  midTeal: '#12808A',
  lightTeal: '#36A9A6',
  green: '#3E7A54',
  darkGreen: '#24543C',
  volcano: '#334052',
  dark: '#131B24',
};

// Sun sits low ahead-left of the starting course: warm glare across the teal water.
export const SUN_DIR = { x: -0.42, y: 0.115, z: 0.90 };

export const START = { x: 0, y: 330, z: 0, heading: 0, throttle: 0.72 };

// The ring course descends gently from the amber high sky towards the carrier.
// Each ring's normal is the direction from the previous ring to the next one.
export const RINGS = [
  { x: 0, y: 318, z: 210, radius: 20 },
  { x: -45, y: 282, z: 420, radius: 20 },
  { x: -95, y: 240, z: 630, radius: 20 },
  { x: -130, y: 198, z: 840, radius: 20 },
  { x: -160, y: 158, z: 1050, radius: 20 },
  { x: -185, y: 120, z: 1260, radius: 20 },
  { x: -205, y: 88, z: 1470, radius: 19 },
  { x: -235, y: 62, z: 1680, radius: 18 },
];

export const CARRIER = {
  x: -650,
  y: 18,
  z: 2020,
  length: 360,
  width: 72,
  deckY: 22,
};

export const VOLCANO = { x: 260, y: 0, z: 1700, radius: 210, height: 270 };

// Low-poly islands: sand skirt, green plateau, palms, and a few recognisable landmarks.
export const ISLANDS = [
  { x: -250, z: 310, r: 62, h: 12, palms: 8, seed: 11 },
  { x: 155, z: 430, r: 82, h: 18, palms: 12, seed: 12, town: true },
  { x: -350, z: 660, r: 100, h: 20, palms: 14, seed: 13, lighthouse: true },
  { x: 250, z: 900, r: 112, h: 22, palms: 18, seed: 14 },
  { x: -470, z: 1180, r: 104, h: 20, palms: 16, seed: 15, town: true },
  { x: 160, z: 1280, r: 110, h: 21, palms: 16, seed: 16 },
  { x: 260, z: 1700, r: 210, h: 18, palms: 26, seed: 17, volcano: true },
  { x: -680, z: 1620, r: 138, h: 20, palms: 14, seed: 18 },
  { x: 90, z: 1810, r: 128, h: 19, palms: 16, seed: 19 },
  { x: -880, z: 2120, r: 160, h: 24, palms: 18, seed: 20 },
];

// Handling values are used directly by flight.js: speed range, acceleration, roll rate,
// turn authority and how strongly the assist levels the wings. They are not cosmetic.
export const PLANES = [
  {
    id: 'laju', name: 'LAJU 71', kind: 'nimble prop',
    minKt: 52, maxKt: 138, accel: 23, rollRate: 2.65, turnRate: 0.92,
    assist: 0.88, stallKt: 42, climb: 11.5, scoreFactor: 1,
    description: 'Nimble prop • quick roll, forgiving stall',
  },
  {
    id: 'garuda', name: 'GARUDA 9', kind: 'balanced jet',
    minKt: 68, maxKt: 212, accel: 33, rollRate: 1.75, turnRate: 0.66,
    assist: 0.62, stallKt: 58, climb: 15, scoreFactor: 1.12,
    description: 'Balanced jet • fast, needs wider turns',
  },
  {
    id: 'gajah', name: 'GAJAH 4', kind: 'heavy lifter',
    minKt: 46, maxKt: 158, accel: 14, rollRate: 1.05, turnRate: 0.40,
    assist: 0.46, stallKt: 38, climb: 8.5, scoreFactor: 1.3,
    description: 'Heavy lifter • slow to roll, high score multiplier',
  },
];

export const PAINTS = [
  { id: 'ivory', name: 'IVORY', body: '#F7F1E2', accent: '#FF6B4A' },
  { id: 'teal', name: 'TEAL', body: '#BFE4DD', accent: '#F5E6C8' },
  { id: 'sunset', name: 'SUNSET', body: '#F3C9A0', accent: '#2EC4B6' },
];

export const MISSIONS = [
  { id: 'run', name: 'NUSANTARA RUN', goal: 'Eight rings, then carrier landing', time: RUN_SECONDS, landingWeight: 1 },
  { id: 'time', name: 'TIME TRIAL', goal: 'Beat the clock — every second counts', time: 65, landingWeight: 0.6 },
  { id: 'qual', name: 'CARRIER QUAL', goal: 'Ring course plus a graded carrier landing', time: 100, landingWeight: 2 },
];

export function ringDirection(index) {
  const from = index === 0 ? START : RINGS[index - 1];
  const to = RINGS[index] ?? CARRIER;
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const len = Math.hypot(dx, dz) || 1;
  return { x: dx / len, z: dz / len };
}
