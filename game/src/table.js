// table.js — the playfield layout: walls, bumpers, slingshots, ramps,
// rollover lanes, drop targets, spinner and orbit sensor.
// Table space is 500 x 760 (see config.js). Ramps are elevated capture
// lanes: the ball rides their path when it enters fast, and passes
// underneath them otherwise, exactly like a real pinball ramp.

import { makeSegment } from './physics.js';

// Outer boundary, clockwise from the top of the left wall. The top is an
// ellipse arc sampled into segments; the bottom opens at the drain between
// the flippers. The right side doubles as the plunger lane's outer wall.
function outerWalls() {
  const segs = [];
  const pts = [];
  // Top arc: ellipse centred (250, 240), rx 238, ry 228, 180deg -> 360deg.
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (Math.PI * i) / 14;
    pts.push([250 + 238 * Math.cos(a), 240 + 228 * Math.sin(a)]);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    segs.push(makeSegment(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  }
  // Left wall down to the flipper. The lower half angles right, so a ball
  // sliding down the wall is fed onto the left flipper instead of dropping
  // straight into an outlane: a straight wall drained every orbit in 4 s.
  segs.push(makeSegment(12, 240, 12, 430));
  segs.push(makeSegment(12, 430, 30, 520));
  segs.push(makeSegment(30, 520, 55, 585));
  segs.push(makeSegment(55, 585, 80, 640));
  segs.push(makeSegment(80, 640, 110, 672));
  segs.push(makeSegment(110, 672, 128, 686));
  // Left inlane floor: guides the ball onto the left flipper.
  segs.push(makeSegment(100, 690, 128, 686));
  // Right wall: straight down beside the plunger lane, all the way to the
  // lane floor. It must NOT curve inward above the lane floor: an earlier
  // curve crossed the lane and knocked a launched ball back out.
  segs.push(makeSegment(488, 240, 488, 712));
  // Right inlane floor, spanning the whole channel between the slingshot
  // and the plunger lane so a falling ball rolls onto the right flipper.
  segs.push(makeSegment(452, 692, 372, 686));
  return segs;
}

// Plunger lane: inner wall separating the lane from the playfield, plus
// the lane floor the ball rests on while waiting to be launched.
function laneWalls() {
  return [
    makeSegment(452, 240, 452, 668, { kind: 'lane' }),
    makeSegment(452, 712, 488, 712, { kind: 'lane' }),
  ];
}

// Slingshot triangles above the flippers. The upper face (kind 'sling')
// kicks the ball; the other two faces are plain walls. kickX/kickY is
// the extra impulse direction, away from the triangle.
function slingshots() {
  // Triangles sit clear of the walls: the gap between a sling's side
  // face and the wall beside it is wider than the ball, so the ball can
  // never wedge in a pocket there (an earlier placement trapped it).
  const left = [
    makeSegment(110, 520, 170, 575, { kind: 'sling', id: 'slingL' }),
    makeSegment(110, 520, 110, 615, { kind: 'wall' }),
    makeSegment(170, 575, 110, 615, { kind: 'wall' }),
  ];
  const right = [
    makeSegment(390, 520, 330, 575, { kind: 'sling', id: 'slingR' }),
    makeSegment(390, 520, 390, 615, { kind: 'wall' }),
    makeSegment(330, 575, 390, 615, { kind: 'wall' }),
  ];
  return left.concat(right);
}

// No lane dividers: the gaps beside the slingshots are too narrow to hold
// a divider and a ball-sized channel each, and a divider there wedged the
// ball. Both sides feed the flippers; the drain is the centre gap.
function laneDividers() {
  return [];
}

export function buildTable() {
  const walls = outerWalls().concat(laneWalls(), slingshots(), laneDividers());
  return {
    walls,
    bumpers: [
      { x: 150, y: 185, r: 26, flash: 0, id: 'bumperL' },
      { x: 250, y: 145, r: 26, flash: 0, id: 'bumperC' },
      { x: 350, y: 185, r: 26, flash: 0, id: 'bumperR' },
    ],
    // Rollover lanes under the top arc: light N-U-S for a bonus.
    lanes: [
      { x: 170, y: 96, r: 13, letter: 'N', lit: false, id: 'laneN' },
      { x: 250, y: 86, r: 13, letter: 'U', lit: false, id: 'laneU' },
      { x: 330, y: 96, r: 13, letter: 'S', lit: false, id: 'laneS' },
    ],
    // Drop targets on the left wall.
    targets: [
      { x: 34, y: 308, r: 12, down: false, id: 'target1' },
      { x: 34, y: 346, r: 12, down: false, id: 'target2' },
      { x: 34, y: 384, r: 12, down: false, id: 'target3' },
    ],
    // Spinner in the middle of the table.
    spinner: { x: 250, y: 322, angle: 0, cooldown: 0, id: 'spinner' },
    // Orbit sensor at the very top of the arc.
    orbit: { x: 250, y: 40, r: 18, cooldown: 0, id: 'orbit' },
    // Capture ramps: point lists; the ball rides the path when it enters
    // the mouth fast and heading along the path.
    ramps: [
      {
        id: 'rampL',
        name: 'RAMP KIRI',
        points: [
          [66, 478], [52, 400], [62, 320], [110, 240],
          [180, 190], [260, 175], [320, 195], [345, 240],
        ],
        flash: 0,
        minSpeed: 520,
      },
      {
        id: 'rampR',
        name: 'RAMP KANAN',
        points: [
          [434, 478], [448, 400], [438, 320], [390, 240],
          [320, 190], [240, 175], [180, 195], [155, 240],
        ],
        flash: 0,
        minSpeed: 520,
      },
    ],
    // Plunger rest position.
    plungerRest: { x: 470, y: 700 },
  };
}

// Length of a ramp path and the point at arc-length s.
export function rampLength(points) {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1][0] - points[i][0];
    const dy = points[i + 1][1] - points[i][1];
    total += Math.sqrt(dx * dx + dy * dy);
  }
  return total;
}

export function rampPointAt(points, s) {
  let remaining = s;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1][0] - points[i][0];
    const dy = points[i + 1][1] - points[i][1];
    const len = Math.sqrt(dx * dx + dy * dy);
    if (remaining <= len || i === points.length - 2) {
      const t = len === 0 ? 0 : Math.min(1, remaining / len);
      return {
        x: points[i][0] + dx * t,
        y: points[i][1] + dy * t,
        tx: len === 0 ? 0 : dx / len,
        ty: len === 0 ? 0 : dy / len,
      };
    }
    remaining -= len;
  }
  const last = points[points.length - 1];
  return { x: last[0], y: last[1], tx: 0, ty: 1 };
}
