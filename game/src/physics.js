// physics.js — fixed-step 2D ball physics for the pinball table.
// Everything is a circle (the ball, bumpers) against line segments
// (walls, rails, slingshots, ramps) plus two rotating flipper segments.
// No wall-clock or random input: step() is a pure function of state.

import { PHYSICS, TABLE } from './config.js';

export function makeBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: TABLE.ballRadius, trail: [] };
}

// A wall segment: {x1,y1,x2,y2,rest,kind}. kind is 'wall' | 'ramp' | 'sling'
// | 'lane' | 'target' | 'oneway'. One-way segments only collide when the
// ball approaches from their front side (used for ramp mouths).
export function makeSegment(x1, y1, x2, y2, opts) {
  const o = opts || {};
  return {
    x1, y1, x2, y2,
    rest: o.rest !== undefined ? o.rest : PHYSICS.wallRestitution,
    kind: o.kind || 'wall',
    id: o.id || '',
  };
}

// Closest point on segment ab to point p.
export function closestOnSegment(px, py, s) {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - s.x1) * dx + (py - s.y1) * dy) / len2;
  if (t < 0) t = 0;
  if (t > 1) t = 1;
  return { x: s.x1 + dx * t, y: s.y1 + dy * t, t };
}

// Push the ball out of a segment and reflect its velocity along the
// segment normal. Returns true when a collision happened.
export function collideSegment(ball, s) {
  const c = closestOnSegment(ball.x, ball.y, s);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const d2 = nx * nx + ny * ny;
  const r = ball.r;
  if (d2 >= r * r) return false;
  let d = Math.sqrt(d2);
  if (d < 0.0001) {
    // Ball centre exactly on the segment: use the segment normal.
    nx = -(s.y2 - s.y1);
    ny = s.x2 - s.x1;
    d = Math.sqrt(nx * nx + ny * ny) || 1;
    nx /= d;
    ny /= d;
    d = 0;
  } else {
    nx /= d;
    ny /= d;
  }
  // One-way segments (ramp mouths): ignore hits from behind.
  if (s.kind === 'oneway') {
    const segNx = -(s.y2 - s.y1);
    const segNy = s.x2 - s.x1;
    const segLen = Math.sqrt(segNx * segNx + segNy * segNy) || 1;
    const dot = nx * (segNx / segLen) + ny * (segNy / segLen);
    if (dot < 0) return false;
  }
  ball.x = c.x + nx * r;
  ball.y = c.y + ny * r;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + s.rest) * vn * nx;
    ball.vy -= (1 + s.rest) * vn * ny;
  }
  return true;
}

// Circle (bumper) collision: reflect and add the bumper's kick.
export function collideCircle(ball, cx, cy, radius, kick) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const d = Math.sqrt(nx * nx + ny * ny);
  const minD = radius + ball.r;
  if (d >= minD || d < 0.0001) return false;
  nx /= d;
  ny /= d;
  ball.x = cx + nx * minD;
  ball.y = cy + ny * minD;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + PHYSICS.bumperRestitution) * vn * nx;
    ball.vy -= (1 + PHYSICS.bumperRestitution) * vn * ny;
  }
  ball.vx += nx * kick;
  ball.vy += ny * kick;
  return true;
}

// A flipper: pivot, current angle, angular velocity, length, radius.
export function makeFlipper(def) {
  return {
    pivotX: def.pivotX,
    pivotY: def.pivotY,
    rest: def.rest,
    active: def.active,
    angle: def.rest,
    omega: 0,
    length: def.length || 76,
    radius: def.radius || 13,
    pressed: false,
    movingUp: false,
  };
}

export function flipperTip(f) {
  return {
    x: f.pivotX + Math.cos(f.angle) * f.length,
    y: f.pivotY + Math.sin(f.angle) * f.length,
  };
}

// Move a flipper toward its target angle; omega tracks the swing so the
// ball can be launched from the flipper's surface speed.
export function stepFlipper(f, dt, swingTime, returnTime) {
  const target = f.pressed ? f.active : f.rest;
  const prev = f.angle;
  const span = Math.abs(f.active - f.rest);
  const speed = span / (f.pressed ? swingTime : returnTime);
  const dir = target > prev ? 1 : target < prev ? -1 : 0;
  let next = prev + dir * speed * dt;
  if ((dir > 0 && next > target) || (dir < 0 && next < target)) next = target;
  f.angle = next;
  f.omega = (next - prev) / dt;
  f.movingUp = f.pressed && Math.abs(next - f.active) > 0.0001;
}

// Ball vs flipper: treat the flipper as a thick segment from pivot to tip.
export function collideFlipper(ball, f) {
  const tip = flipperTip(f);
  const seg = { x1: f.pivotX, y1: f.pivotY, x2: tip.x, y2: tip.y };
  const c = closestOnSegment(ball.x, ball.y, seg);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const rr = ball.r + f.radius;
  const d2 = nx * nx + ny * ny;
  if (d2 >= rr * rr) return false;
  let d = Math.sqrt(d2);
  if (d < 0.0001) {
    nx = 0;
    ny = -1;
    d = 0;
  } else {
    nx /= d;
    ny /= d;
  }
  ball.x = c.x + nx * rr;
  ball.y = c.y + ny * rr;
  // Surface velocity of the flipper at the contact point.
  const rx = c.x - f.pivotX;
  const ry = c.y - f.pivotY;
  const svx = -f.omega * ry;
  const svy = f.omega * rx;
  const relVx = ball.vx - svx;
  const relVy = ball.vy - svy;
  const vn = relVx * nx + relVy * ny;
  if (vn < 0) {
    ball.vx -= 1.45 * vn * nx;
    ball.vy -= 1.45 * vn * ny;
  }
  // A rising flipper adds a crisp upward launch, stronger near the tip.
  if (f.movingUp) {
    const along = Math.min(1, Math.max(0, c.t));
    ball.vy -= PHYSICS.flipperImpulse * 0.35 * along * dtBoost(f);
    ball.vx += svx * 0.25;
  }
  return true;
}

function dtBoost(f) {
  // Normalised swing speed: 1 while the flipper is travelling.
  return Math.abs(f.omega) > 1 ? 1 : Math.abs(f.omega);
}

// Clamp speed and integrate one fixed step.
export function integrate(ball, dt) {
  ball.vy += PHYSICS.gravity * dt;
  const drag = 1 - PHYSICS.airDrag * dt;
  ball.vx *= drag;
  ball.vy *= drag;
  const sp = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  if (sp > PHYSICS.maxSpeed) {
    ball.vx = (ball.vx / sp) * PHYSICS.maxSpeed;
    ball.vy = (ball.vy / sp) * PHYSICS.maxSpeed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
}
