// shots.js — deterministic states for the screenshots, driven by
// ?shot=start|play|end. Each state is built from fixed numbers only, so
// the same URL always renders the same frame.

import { makeBall } from './physics.js';

function setBall(g, x, y, vx, vy, trail) {
  g.ball = makeBall(x, y);
  g.ball.vx = vx || 0;
  g.ball.vy = vy || 0;
  g.ball.trail = trail || [];
}

function fakeTrail(x, y, vx, vy, n) {
  const pts = [];
  for (let i = n; i >= 1; i--) {
    pts.push({ x: x - vx * 0.008 * i, y: y - vy * 0.008 * i });
  }
  return pts;
}

export function applyShot(g, shot) {
  if (shot === 'start') {
    // Title screen: full table, ball parked in the plunger lane.
    g.state = 'title';
    g.score = 0;
    g.highScore = 48200;
    g.multiplier = 1;
    g.ballBonus = 0;
    g.ballsLeft = 3;
    g.ballNumber = 1;
    setBall(g, 470, 700, 0, 0);
    g.eventLog = [
      'Selamat datang di meja neon.',
      'Tekan SPASI untuk main.',
      'Z / M — flipper kiri / kanan.',
    ];
  } else if (shot === 'play') {
    // Mid-game: ball smashing through the bumpers, score chasing,
    // lanes half lit, one target down, left ramp just hit.
    g.state = 'play';
    g.score = 12450;
    g.highScore = 48200;
    g.multiplier = 3;
    g.ballBonus = 8450;
    g.ballsLeft = 2;
    g.ballNumber = 2;
    setBall(g, 258, 218, 260, -420, fakeTrail(258, 218, 260, -420, 12));
    g.table.bumpers[1].flash = 10;
    g.table.lanes[0].lit = true;
    g.table.lanes[1].lit = true;
    g.table.targets[0].down = true;
    g.table.ramps[0].flash = 14;
    g.rampsHit = { left: 2, right: 1 };
    g.table.spinner.angle = 0.7;
    g.flipperR.angle = g.flipperR.active;
    g.eventLog = [
      'Bumper +300',
      'Lane N +450',
      'Lane U +450',
      'RAMP KIRI +1500',
      'Target +450',
      'Spinner +300',
      'PENGALI x3!',
    ];
    g.banner = 'RAMP KIRI +500!';
    g.bannerFrames = 80;
  } else if (shot === 'end') {
    // Game over: final score with a new record.
    g.state = 'gameover';
    g.score = 48200;
    g.highScore = 48200;
    g.multiplier = 1;
    g.ballBonus = 0;
    g.ballsLeft = 0;
    g.ballNumber = 3;
    g.rampsHit = { left: 4, right: 3 };
    g.table.lanes[0].lit = true;
    g.table.lanes[2].lit = true;
    g.table.targets[1].down = true;
    g.table.targets[2].down = true;
    g.eventLog = [
      'RAMP KANAN +2500',
      'Bank target +5000',
      'DRAIN — bola hilang.',
      'GAME OVER — skor akhir 48200',
    ];
  }
}
