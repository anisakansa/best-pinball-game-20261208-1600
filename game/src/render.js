// render.js — every pixel of PINBALL NUSANTARA. Canvas 1280x800: the
// portrait table sits in the middle, a title panel on the left and the
// score panel on the right. All animation is driven by the game's frame
// counter, never by wall-clock time.

import { COLORS, TABLE, FLIPPERS } from './config.js';
import { flipperTip } from './physics.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtScore(n) {
  return String(Math.max(0, Math.floor(n))).padStart(7, '0');
}

function drawPanel(ctx, x, y, w, h, title) {
  ctx.fillStyle = COLORS.panel;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 16, y + 26);
  }
}

function drawLeftPanel(ctx, g) {
  const x = 16;
  drawPanel(ctx, x, 12, 358, 776);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PINBALL', x + 18, 92);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('NUSANTARA', x + 18, 128);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Meja neon pasar malam —', x + 18, 156);
  ctx.fillText('flipper, bumper, ramp, dan drain.', x + 18, 178);

  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('CARA MAIN', x + 18, 224);
  ctx.fillStyle = COLORS.text;
  ctx.font = '15px system-ui, sans-serif';
  const controls = [
    'Z / ←  flipper kiri',
    'M / →  flipper kanan',
    'SPASI tahan + lepas: plunger',
    'A / D  nudge (jangan tilt!)',
    'Klik kiri/kanan meja: flipper',
    'R  mulai lagi setelah game over',
  ];
  controls.forEach((line, i) => ctx.fillText(line, x + 18, 250 + i * 24));

  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('MISI', x + 18, 424);
  ctx.fillStyle = COLORS.text;
  ctx.font = '15px system-ui, sans-serif';
  const missions = [
    'N-U-S  nyalakan 3 lane → x2..x5',
    'Target merah: ketiganya → +1.000',
    'Ramp kiri/kanan → +500',
    'Orbit penuh di atas → +250',
    'Skill shot dari plunger → +1.000',
  ];
  missions.forEach((line, i) => ctx.fillText(line, x + 18, 450 + i * 24));

  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('REKOR', x + 18, 600);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(fmtScore(g.highScore), x + 18, 632);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Bola: 3 per permainan. Drain = bola hilang.', x + 18, 668);
  ctx.fillText('Semua fisika fixed-step, tanpa acak.', x + 18, 690);
  ctx.fillText('Dibuat untuk make.fun — 100% original.', x + 18, 748);
}

function drawRightPanel(ctx, g) {
  const x = 910;
  drawPanel(ctx, x, 12, 354, 776);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SKOR', x + 18, 62);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 52px system-ui, monospace';
  ctx.fillText(fmtScore(g.score), x + 18, 118);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Pengali  x' + g.multiplier, x + 18, 152);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Bonus bola ini: ' + fmtScore(g.ballBonus), x + 18, 180);

  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('BOLA', x + 18, 224);
  for (let i = 0; i < 3; i++) {
    const bx = x + 30 + i * 44;
    const by = 246;
    ctx.beginPath();
    ctx.arc(bx, by, 15, 0, Math.PI * 2);
    ctx.fillStyle = i < g.ballsLeft ? COLORS.ball : '#2c2a4a';
    ctx.fill();
    ctx.strokeStyle = COLORS.rail;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Bola ke-' + (g.ballNumber) + ' dari 3', x + 18, 296);

  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('RAMP', x + 18, 332);
  ctx.fillStyle = COLORS.text;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Kiri:  ' + (g.rampsHit.left > 0 ? g.rampsHit.left + 'x kena' : 'belum kena'), x + 18, 358);
  ctx.fillText('Kanan: ' + (g.rampsHit.right > 0 ? g.rampsHit.right + 'x kena' : 'belum kena'), x + 18, 382);

  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('KEJADIAN', x + 18, 428);
  ctx.fillStyle = COLORS.text;
  ctx.font = '14px system-ui, sans-serif';
  const log = g.eventLog.slice(-8);
  log.forEach((line, i) => ctx.fillText(line, x + 18, 454 + i * 22));

  if (g.tilted) {
    ctx.fillStyle = '#ff5d5d';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('TILT!', x + 18, 660);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Flipper terkunci sebentar.', x + 18, 686);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('v1.0 — deterministik, seed tetap', x + 18, 762);
}

function drawRamp(ctx, ramp) {
  const pts = ramp.points;
  const lit = ramp.flash > 0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Elevated band, kept narrow so the bumpers and lanes stay visible.
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.strokeStyle = lit ? '#5fb8d8' : '#1d4b66';
  ctx.lineWidth = 26;
  ctx.stroke();
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.strokeStyle = lit ? '#2a9db8' : '#155a75';
  ctx.lineWidth = 19;
  ctx.stroke();
  // Rails.
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.strokeStyle = lit ? COLORS.railGlow : COLORS.rail;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Mouth label.
  ctx.fillStyle = lit ? '#ffffff' : COLORS.dim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ramp.name, pts[0][0], pts[0][1] + 26);
  ctx.textAlign = 'left';
}

function drawTable(ctx, g) {
  const ox = TABLE.offsetX;
  const oy = TABLE.offsetY;
  ctx.save();
  ctx.translate(ox, oy);
  // Table body.
  ctx.fillStyle = COLORS.table;
  rr(ctx, 0, 0, TABLE.width, TABLE.height, 26);
  ctx.fill();
  ctx.strokeStyle = COLORS.tableEdge;
  ctx.lineWidth = 4;
  ctx.stroke();
  // Inner glow ring.
  ctx.strokeStyle = 'rgba(138,134,255,0.25)';
  ctx.lineWidth = 2;
  rr(ctx, 6, 6, TABLE.width - 12, TABLE.height - 12, 22);
  ctx.stroke();

  // Ramps (elevated, drawn under the bumpers).
  g.table.ramps.forEach((ramp) => drawRamp(ctx, ramp));

  // Walls.
  ctx.strokeStyle = COLORS.rail;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  g.table.walls.forEach((s) => {
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  });

  // Rollover lanes.
  g.table.lanes.forEach((lane) => {
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, lane.r, 0, Math.PI * 2);
    ctx.fillStyle = lane.lit ? COLORS.laneLit : COLORS.laneDark;
    ctx.fill();
    ctx.strokeStyle = lane.lit ? '#baffdf' : COLORS.rail;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = lane.lit ? '#06281a' : COLORS.text;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lane.letter, lane.x, lane.y + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  });

  // Drop targets.
  g.table.targets.forEach((t) => {
    ctx.fillStyle = t.down ? COLORS.targetDown : COLORS.targetUp;
    rr(ctx, t.x - 8, t.y - 14, 16, 28, 4);
    ctx.fill();
    ctx.strokeStyle = COLORS.rail;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // Spinner.
  const sp = g.table.spinner;
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(sp.angle);
  ctx.fillStyle = '#ff9f1c';
  rr(ctx, -4, -26, 8, 52, 4);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLORS.dim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPINNER +100', sp.x, sp.y + 44);
  ctx.textAlign = 'left';

  // Bumpers.
  g.table.bumpers.forEach((b) => {
    const lit = b.flash > 0;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
    ctx.fillStyle = lit ? 'rgba(255,61,129,0.35)' : 'rgba(255,61,129,0.12)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ff7aa8' : COLORS.bumperCap;
    ctx.fill();
    ctx.strokeStyle = COLORS.bumperRing;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 10, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ffffff' : '#ffd9e8';
    ctx.fill();
    ctx.fillStyle = '#7a1030';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100', b.x, b.y);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  });

  // Orbit label at the top.
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ORBIT +250', 250, 66);
  ctx.textAlign = 'left';

  // Plunger spring (power meter while charging).
  if (g.state === 'plunge') {
    const power = g.plungerPower;
    ctx.fillStyle = '#3a2a12';
    rr(ctx, 462, 716, 16, 26, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    const h = 6 + power * 18;
    rr(ctx, 462, 742 - h, 16, h, 4);
    ctx.fill();
  }

  // Drain label.
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DRAIN', 250, 742);
  ctx.textAlign = 'left';

  // Flippers.
  [g.flipperL, g.flipperR].forEach((f) => {
    const tip = flipperTip(f);
    ctx.strokeStyle = COLORS.flipperEdge;
    ctx.lineWidth = f.radius * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f.pivotX, f.pivotY);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = COLORS.flipper;
    ctx.lineWidth = f.radius * 2 - 5;
    ctx.beginPath();
    ctx.moveTo(f.pivotX, f.pivotY);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(f.pivotX, f.pivotY, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
  });

  // Ball trail, then the ball.
  const ball = g.ball;
  if (ball && g.state !== 'title') {
    ball.trail.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, ball.r * (0.35 + (0.6 * i) / ball.trail.length), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244,246,255,' + (0.05 + (0.16 * i) / ball.trail.length) + ')';
      ctx.fill();
    });
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(244,246,255,0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.ball;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x - 3, ball.y - 3, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.restore();
}

function drawOverlay(ctx, g) {
  const cx = 640;
  if (g.state === 'title') {
    ctx.fillStyle = 'rgba(10,8,32,0.72)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('PINBALL NUSANTARA', cx, 300);
    ctx.fillStyle = COLORS.text;
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillText('Tiga bola. Satu meja neon. Skor setinggi mungkin.', cx, 348);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = (g.frame % 60) < 40 ? '#ffffff' : COLORS.dim;
    ctx.fillText('TEKAN SPASI UNTUK MAIN', cx, 420);
    ctx.fillStyle = COLORS.dim;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Z / M atau klik kiri / kanan — flipper   •   SPASI — plunger', cx, 470);
    ctx.textAlign = 'left';
  } else if (g.state === 'gameover') {
    ctx.fillStyle = 'rgba(10,8,32,0.78)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('GAME OVER', cx, 300);
    ctx.fillStyle = COLORS.text;
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillText('Skor akhir: ' + fmtScore(g.score), cx, 352);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = g.score >= g.highScore && g.score > 0 ? COLORS.laneLit : COLORS.dim;
    ctx.fillText(
      g.score >= g.highScore && g.score > 0 ? 'REKOR BARU!' : 'Rekor: ' + fmtScore(g.highScore),
      cx, 392,
    );
    ctx.fillStyle = (g.frame % 60) < 40 ? '#ffffff' : COLORS.dim;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('TEKAN R UNTUK MAIN LAGI', cx, 452);
    ctx.textAlign = 'left';
  } else if (g.banner) {
    // Mid-table, in the empty space between the spinner and the slingshots,
    // so it never covers the lanes, bumpers or score.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(g.banner, cx, 440);
    ctx.textAlign = 'left';
  }
}

export function render(ctx, g) {
  // Backdrop.
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#0a0820');
  grad.addColorStop(1, '#171233');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  drawLeftPanel(ctx, g);
  drawRightPanel(ctx, g);
  drawTable(ctx, g);
  drawOverlay(ctx, g);
}
