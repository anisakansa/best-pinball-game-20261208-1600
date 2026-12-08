// main.js — game state, fixed-step loop, scoring and the plunger.
// The loop runs at a fixed 1/120 s step with an accumulator; rendering
// follows the frame counter. No wall-clock or random input anywhere:
// the only randomness is the seeded generator from random.js.

import { COLORS, FLIPPERS, GAME, PHYSICS, SCORE, TABLE } from './config.js';
import { makeRng } from './random.js';
import {
  collideCircle,
  collideFlipper,
  collideSegment,
  integrate,
  makeBall,
  makeFlipper,
  stepFlipper,
} from './physics.js';
import { buildTable, rampLength, rampPointAt } from './table.js';
import { makeAudio } from './audio.js';
import { render } from './render.js';
import { makeInput } from './input.js';
import { applyShot } from './shots.js';

const SLING_KICK = {
  slingL: { x: 0.43, y: -0.9 },
  slingR: { x: -0.43, y: -0.9 },
};

export function makeGame(canvas) {
  const ctx = canvas.getContext('2d');
  const audio = makeAudio();
  const rng = makeRng(GAME.seed);
  const g = {
    canvas,
    ctx,
    audio,
    rng,
    table: buildTable(),
    flipperL: makeFlipper(FLIPPERS.left),
    flipperR: makeFlipper(FLIPPERS.right),
    ball: null,
    state: 'title',
    frame: 0,
    score: 0,
    highScore: 0,
    multiplier: 1,
    ballBonus: 0,
    ballsLeft: GAME.ballsPerGame,
    ballNumber: 1,
    plungerPower: 0,
    charging: false,
    eventLog: ['Selamat datang di meja neon.'],
    banner: '',
    bannerFrames: 0,
    tilted: false,
    tiltFrames: 0,
    nudgeCount: 0,
    nudgeWindow: 0,
    nudgeCooldown: 0,
    slingCooldown: 0,
    rampRide: null,
    skillShotArmed: false,
    rampsHit: { left: 0, right: 0 },
    frameCount: 0,
  };
  return g;
}

function log(g, line) {
  g.eventLog.push(line);
  if (g.eventLog.length > 12) g.eventLog.shift();
}

function showBanner(g, text, frames) {
  g.banner = text;
  g.bannerFrames = frames || 90;
}

function addScore(g, base, label) {
  const pts = base * g.multiplier;
  g.score += pts;
  g.ballBonus += pts;
  if (label) log(g, label + ' +' + pts);
  return pts;
}

function serveBall(g) {
  const rest = g.table.plungerRest;
  g.ball = makeBall(rest.x, rest.y);
  g.ball.trail = [];
  g.plungerPower = 0;
  g.charging = false;
  g.rampRide = null;
  g.skillShotArmed = false;
  g.state = 'plunge';
}

function newGame(g) {
  g.score = 0;
  g.multiplier = 1;
  g.ballBonus = 0;
  g.ballsLeft = GAME.ballsPerGame;
  g.ballNumber = 1;
  g.rampsHit = { left: 0, right: 0 };
  g.tilted = false;
  g.tiltFrames = 0;
  g.nudgeCount = 0;
  g.eventLog = ['Permainan baru — 3 bola.'];
  g.table.lanes.forEach((l) => { l.lit = false; });
  g.table.targets.forEach((t) => { t.down = false; });
  serveBall(g);
}

function launchBall(g) {
  if (!g.ball) return;
  const power = g.plungerPower;
  g.ball.vy = -(PHYSICS.plungerMin + (PHYSICS.plungerMax - PHYSICS.plungerMin) * power);
  g.ball.vx = 0;
  g.state = 'play';
  g.charging = false;
  g.skillShotArmed = true;
  g.audio.launch();
  log(g, 'Plunger ' + Math.round(power * 100) + '% — bola meluncur!');
}

function onDrain(g) {
  g.audio.drain();
  g.ballsLeft -= 1;
  log(g, 'DRAIN — bola hilang. Skor bola: ' + g.ballBonus);
  g.ballBonus = 0;
  g.multiplier = 1;
  g.table.lanes.forEach((l) => { l.lit = false; });
  g.table.targets.forEach((t) => { t.down = false; });
  if (g.ballsLeft > 0) {
    g.ballNumber += 1;
    serveBall(g);
  } else {
    g.state = 'gameover';
    if (g.score > g.highScore) g.highScore = g.score;
    g.audio.gameOver();
    log(g, 'GAME OVER — skor akhir ' + g.score);
  }
}

function checkRampCapture(g) {
  if (g.rampRide || !g.ball) return;
  const ball = g.ball;
  const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  for (const ramp of g.table.ramps) {
    const mouth = ramp.points[0];
    const dx = ball.x - mouth[0];
    const dy = ball.y - mouth[1];
    if (dx * dx + dy * dy > 30 * 30) continue;
    if (speed < ramp.minSpeed) continue;
    const tx = ramp.points[1][0] - mouth[0];
    const ty = ramp.points[1][1] - mouth[1];
    const tl = Math.sqrt(tx * tx + ty * ty) || 1;
    const along = (ball.vx * tx + ball.vy * ty) / (tl * speed);
    if (along < 0.45) continue;
    g.rampRide = { ramp, s: 0, speed, length: rampLength(ramp.points) };
    ramp.flash = 18;
    addScore(g, SCORE.ramp, ramp.name);
    if (ramp.id === 'rampL') g.rampsHit.left += 1;
    else g.rampsHit.right += 1;
    g.audio.ramp();
    showBanner(g, ramp.name + ' +500!', 80);
    break;
  }
}

function stepRampRide(g, dt) {
  const ride = g.rampRide;
  ride.speed *= 1 - 0.12 * dt;
  ride.s += ride.speed * dt;
  const pos = rampPointAt(ride.ramp.points, ride.s);
  g.ball.x = pos.x;
  g.ball.y = pos.y;
  g.ball.vx = pos.tx * ride.speed;
  g.ball.vy = pos.ty * ride.speed;
  g.ball.trail.push({ x: pos.x, y: pos.y });
  if (g.ball.trail.length > 14) g.ball.trail.shift();
  if (ride.s >= ride.length) {
    g.ball.vx = pos.tx * ride.speed * 0.9;
    g.ball.vy = pos.ty * ride.speed * 0.9;
    g.rampRide = null;
  }
}

function checkSensors(g) {
  const ball = g.ball;
  if (!ball) return;
  // Rollover lanes.
  for (const lane of g.table.lanes) {
    const dx = ball.x - lane.x;
    const dy = ball.y - lane.y;
    if (dx * dx + dy * dy < (lane.r + ball.r) * (lane.r + ball.r) && !lane.lit) {
      lane.lit = true;
      addScore(g, SCORE.lane, 'Lane ' + lane.letter);
      g.audio.lane();
      if (g.skillShotArmed) {
        g.skillShotArmed = false;
        addScore(g, SCORE.skillShot, 'SKILL SHOT');
        showBanner(g, 'SKILL SHOT +1000!', 100);
      }
      if (g.table.lanes.every((l) => l.lit)) {
        g.multiplier = Math.min(GAME.maxMultiplier, g.multiplier + 1);
        addScore(g, SCORE.laneSet, 'N-U-S lengkap');
        g.table.lanes.forEach((l) => { l.lit = false; });
        showBanner(g, 'PENGALI x' + g.multiplier + '!', 100);
        g.audio.bonus();
      }
    }
  }
  // Drop targets.
  for (const t of g.table.targets) {
    const dx = ball.x - t.x;
    const dy = ball.y - t.y;
    if (dx * dx + dy * dy < (t.r + ball.r) * (t.r + ball.r) && !t.down) {
      t.down = true;
      addScore(g, SCORE.target, 'Target');
      g.audio.target();
      if (g.table.targets.every((x) => x.down)) {
        addScore(g, SCORE.targetBank, 'Bank target');
        g.table.targets.forEach((x) => { x.down = false; });
        showBanner(g, 'BANK TARGET +1000!', 100);
        g.audio.bonus();
      }
    }
  }
  // Spinner.
  const sp = g.table.spinner;
  if (Math.abs(ball.x - sp.x) < 16 && ball.y > sp.y - 28 && ball.y < sp.y + 28 && sp.cooldown <= 0) {
    sp.cooldown = 24;
    addScore(g, SCORE.spinner, 'Spinner');
    sp.spin = 0.6;
  }
  // Orbit sensor at the top of the arc.
  const ob = g.table.orbit;
  const odx = ball.x - ob.x;
  const ody = ball.y - ob.y;
  if (odx * odx + ody * ody < (ob.r + ball.r) * (ob.r + ball.r) && Math.abs(ball.vx) > 200 && ob.cooldown <= 0) {
    ob.cooldown = 120;
    addScore(g, SCORE.orbit, 'ORBIT');
    showBanner(g, 'ORBIT +250!', 70);
  }
}

function stepGame(g, dt) {
  g.frame += 1;
  g.frameCount += 1;
  if (g.bannerFrames > 0) {
    g.bannerFrames -= 1;
    if (g.bannerFrames === 0) g.banner = '';
  }
  for (const b of g.table.bumpers) if (b.flash > 0) b.flash -= 1;
  for (const r of g.table.ramps) if (r.flash > 0) r.flash -= 1;
  if (g.table.spinner.cooldown > 0) g.table.spinner.cooldown -= 1;
  if (g.table.orbit.cooldown > 0) g.table.orbit.cooldown -= 1;
  if (g.slingCooldown > 0) g.slingCooldown -= 1;
  if (g.nudgeCooldown > 0) g.nudgeCooldown -= 1;
  if (g.nudgeWindow > 0) {
    g.nudgeWindow -= 1;
    if (g.nudgeWindow === 0) g.nudgeCount = 0;
  }
  if (g.tilted) {
    g.tiltFrames -= 1;
    if (g.tiltFrames <= 0) {
      g.tilted = false;
      log(g, 'Tilt selesai — flipper aktif lagi.');
    }
  }
  // Spinner rotation decays.
  const sp = g.table.spinner;
  if (sp.spin) {
    sp.angle += sp.spin;
    sp.spin *= 1 - 2.4 * dt;
    if (Math.abs(sp.spin) < 0.02) sp.spin = 0;
  }

  if (g.tilted) {
    g.flipperL.pressed = false;
    g.flipperR.pressed = false;
  }
  stepFlipper(g.flipperL, dt, FLIPPERS.swingTime, FLIPPERS.returnTime);
  stepFlipper(g.flipperR, dt, FLIPPERS.swingTime, FLIPPERS.returnTime);

  if (g.state === 'plunge') {
    if (g.charging && g.ball) {
      g.plungerPower = Math.min(1, g.plungerPower + dt / 1.2);
    }
    // Keep the ball parked in the lane while it waits.
    if (g.ball && Math.abs(g.ball.vy) < 1) {
      g.ball.vx = 0;
      g.ball.vy = 0;
    }
  }

  if (!g.ball || g.state === 'title' || g.state === 'gameover') return;

  if (g.rampRide) {
    stepRampRide(g, dt);
    return;
  }

  const ball = g.ball;
  // Substep the ball: at top speed it travels ~12 px per fixed step, more
  // than its own radius, so a single step could carry it clean through a
  // zero-thickness wall and out of the table. Three substeps keep every
  // move under 4 px, smaller than the ball, so a wall is always met.
  const SUB = 3;
  let hitFlipper = false;
  for (let s = 0; s < SUB; s++) {
    const h = dt / SUB;
    integrate(ball, h);
    for (const wall of g.table.walls) {
      if (collideSegment(ball, wall) && wall.kind === 'sling' && g.slingCooldown <= 0) {
        const kick = SLING_KICK[wall.id] || { x: 0, y: -1 };
        ball.vx += kick.x * PHYSICS.slingKick;
        ball.vy += kick.y * PHYSICS.slingKick;
        addScore(g, SCORE.slingshot, 'Slingshot');
        g.audio.sling();
        g.slingCooldown = 8;
      }
    }
    for (const b of g.table.bumpers) {
      if (collideCircle(ball, b.x, b.y, b.r, PHYSICS.bumperKick)) {
        b.flash = 12;
        addScore(g, SCORE.bumper, 'Bumper');
        g.audio.bumper();
        g.skillShotArmed = false;
      }
    }
    if (collideFlipper(ball, g.flipperL) || collideFlipper(ball, g.flipperR)) {
      hitFlipper = true;
    }
  }
  if (hitFlipper) g.skillShotArmed = false;

  checkRampCapture(g);
  checkSensors(g);

  // Drain, or fall back into the plunger lane for a re-serve.
  if (ball.y > TABLE.drainY) {
    if (ball.x >= TABLE.laneWallX) {
      serveBall(g);
      log(g, 'Bola kembali ke plunger.');
    } else {
      onDrain(g);
    }
  }
}

function startLoop(g) {
  let last = 0;
  let acc = 0;
  const dt = PHYSICS.step;
  function frame(ts) {
    if (last === 0) last = ts;
    let elapsed = (ts - last) / 1000;
    last = ts;
    if (elapsed > 0.1) elapsed = 0.1;
    if (elapsed < 0) elapsed = 0;
    acc += elapsed;
    let guard = 0;
    while (acc >= dt && guard < 40) {
      stepGame(g, dt);
      acc -= dt;
      guard += 1;
    }
    if (guard >= 40) acc = 0;
    render(g.ctx, g);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function boot(canvas) {
  const g = makeGame(canvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = params.get('seed');
  if (seed) g.rng = makeRng(parseInt(seed, 10) || GAME.seed);

  makeInput(canvas, {
    onFlipper(side, down) {
      if (g.state === 'title' || g.state === 'gameover') return;
      if (side === 'left') {
        if (down && !g.flipperL.pressed) g.audio.flipper();
        g.flipperL.pressed = down;
      } else {
        if (down && !g.flipperR.pressed) g.audio.flipper();
        g.flipperR.pressed = down;
      }
    },
    onSpace(down) {
      if (down) {
        if (g.state === 'title') {
          newGame(g);
        } else if (g.state === 'plunge') {
          g.charging = true;
        }
      } else if (g.charging && g.state === 'plunge') {
        launchBall(g);
      }
    },
    onNudge(dir) {
      if (g.state !== 'play' || !g.ball || g.tilted || g.nudgeCooldown > 0) return;
      g.ball.vx += dir * 140;
      g.ball.vy -= 40;
      g.nudgeCooldown = GAME.nudgeCooldownFrames;
      g.nudgeCount += 1;
      g.nudgeWindow = GAME.tiltWindowFrames;
      if (g.nudgeCount >= 3) {
        g.tilted = true;
        g.tiltFrames = GAME.tiltLockFrames;
        showBanner(g, 'TILT!', 140);
        log(g, 'TILT — kebanyakan nudge!');
      }
    },
    onRestart() {
      if (g.state === 'gameover') newGame(g);
    },
    onStart() {
      if (g.state === 'title') newGame(g);
      else if (g.state === 'gameover') newGame(g);
    },
    onPointerDown(side) {
      if (g.state === 'title') newGame(g);
      else if (g.state === 'gameover') newGame(g);
    },
    onPointerUp() {},
  });

  if (shot) {
    // Deterministic single frame for screenshots: no loop, no audio.
    g.audio.muted = true;
    applyShot(g, shot);
    render(g.ctx, g);
    return g;
  }
  startLoop(g);
  return g;
}
