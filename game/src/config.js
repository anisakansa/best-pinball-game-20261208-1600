// config.js — every fixed number for PINBALL NUSANTARA lives here.
// Table-local coordinates: playfield is 500 wide, 760 tall, drawn with an
// offset inside the 1280x800 canvas. All physics runs in table space.

export const TABLE = {
  width: 500,
  height: 760,
  // Canvas placement of the table's top-left corner.
  offsetX: 390,
  offsetY: 12,
  wallLeft: 12,
  wallRight: 488,
  wallTop: 14,
  // Plunger lane: right-hand channel separated from the playfield.
  laneWallX: 452,
  laneTopY: 58,
  laneBottomY: 668,
  drainY: 748,
  ballRadius: 10,
};

export const PHYSICS = {
  gravity: 1500, // px per second squared, downward
  step: 1 / 120, // fixed timestep, seconds
  maxSpeed: 1400,
  wallRestitution: 0.52,
  bumperRestitution: 1.05,
  bumperKick: 560,
  slingKick: 420,
  flipperImpulse: 980,
  airDrag: 0.12, // per second, mild
  plungerMin: 720,
  plungerMax: 1560,
};

// Flipper pivots and swing, in table space. Angles in radians, measured
// from the +x axis, y pointing down. The left flipper's tip rests pointing
// down toward the centre drain and swings up; the right flipper mirrors it.
// Rest tips sit at (217,722) and (283,722): a 66 px drain gap between them.
export const FLIPPERS = {
  length: 76,
  radius: 13,
  left: { pivotX: 150, pivotY: 686, rest: (28 * Math.PI) / 180, active: (-32 * Math.PI) / 180 },
  right: { pivotX: 350, pivotY: 686, rest: (152 * Math.PI) / 180, active: (212 * Math.PI) / 180 },
  // Time (seconds) for a flipper to travel rest -> active.
  swingTime: 0.07,
  returnTime: 0.14,
};

export const SCORE = {
  bumper: 100,
  slingshot: 50,
  target: 150,
  targetBank: 1000,
  lane: 150,
  laneSet: 1000,
  ramp: 500,
  orbit: 250,
  skillShot: 1000,
  spinner: 100,
};

export const GAME = {
  ballsPerGame: 3,
  maxMultiplier: 5,
  seed: 20261208,
  // Nudge: at most 3 quick nudges, then TILT locks the flippers.
  nudgeCooldownFrames: 36,
  tiltWindowFrames: 180,
  tiltLockFrames: 240,
};

// Palette: night-market neon on deep indigo.
export const COLORS = {
  table: '#141233',
  tableEdge: '#2c2a5e',
  rail: '#8a86ff',
  railGlow: '#b7b3ff',
  bumperCap: '#ff3d81',
  bumperRing: '#ffd23d',
  flipper: '#ffcf3d',
  flipperEdge: '#ff9f1c',
  ball: '#f4f6ff',
  ballShade: '#9aa3c7',
  laneLit: '#37e6a0',
  laneDark: '#274b3a',
  targetUp: '#ff5d5d',
  targetDown: '#4a2b2b',
  ramp: '#37c8e6',
  text: '#f4f6ff',
  dim: '#8a86b8',
  gold: '#ffd23d',
  panel: '#0e0c26',
  panelEdge: '#2c2a5e',
};
