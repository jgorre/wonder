/**
 * The six living scenes the concept stills look at, each a painter of a 1600×900 picture.
 * The cattle drive is the film's own shot 1.1, painted by its own painter: the tile and the shot
 * are one picture. The other five are placeholders: simple, and only good enough to judge a wall by.
 *
 * Every scene stands on the same horizon as 1.1 (HZ), with its subject near x = 800, so a wall may
 * show a narrow slice of it or all of it.
 */
import { atmosphere, AIR } from '../../../src/engine/atmosphere';
import { TAU, clamp, circle, ease, lerp, poly, prng, rgba, rr, type Ctx } from '../../../src/engine/draw';
import { glow, haze, streak } from '../../../src/engine/house';
import { steerSide } from '../../../topics/cattle-drive/herd/anatomy';
import { paint11 } from '../../../topics/cattle-drive/scenes/ch1/s11';

export type SceneName = 'cattle' | 'chip' | 'bank' | 'ranch' | 'after' | 'sky';
export const HZ = 530;

export const QUESTIONS: Record<SceneName, string> = {
  cattle: 'How did a cattle drive work?',
  chip: 'How are AI chips made?',
  bank: 'How does a bank work?',
  ranch: 'How does a ranch make money?',
  after: 'Where do chips go after the factory?',
  sky: 'Why is the sky blue?',
};
export const NOTE = 'Free. No ads. No accounts. Made to make you curious.';

const air = atmosphere(AIR.cattle, { seed: 3, light: [800, 400] });

function fill(c: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [u, col] of stops) g.addColorStop(u, col);
  c.fillStyle = g;
  c.fillRect(0, y0, 1600, y1 - y0);
}

/** 1.1 as the film has it, a moment after it has come up from the dark. */
function cattle(c: Ctx, k: number, t: number) {
  paint11(c, { t: 2 + t, duration: 20, life: 2 + t, film: 2 + t, k, scale: 1, reduced: false, live: false });
}

/** Light drawing on a wafer: one beam, one burning point, the dies it has already drawn. */
function chip(c: Ctx, _k: number, t: number, live: number) {
  fill(c, 0, HZ, [[0, '#070420'], [0.45, '#160d4e'], [1, '#3a27a6']]);
  fill(c, HZ, 900, [[0, '#1c1262'], [0.3, '#0d0834'], [0.62, '#060318'], [1, '#05020f']]);
  haze(c, 800, HZ - 30, 760, 300, '#5a3cff', 0.5);
  // the wafer, lying on the floor of the room
  const [X, Y, RX, RY] = [800, HZ + 34, 330, 74];
  c.save();
  c.beginPath();
  c.ellipse(X, Y + 5, RX, RY, 0, 0, TAU);
  c.fillStyle = '#0a0628';
  c.fill();
  c.beginPath();
  c.ellipse(X, Y, RX, RY, 0, 0, TAU);
  const g = c.createLinearGradient(X - RX, Y, X + RX, Y);
  for (const [u, col] of [[0, '#2a1c86'], [0.3, '#4d55d8'], [0.5, '#a58cff'], [0.7, '#4f49cc'], [1, '#251878']] as const) g.addColorStop(u, col);
  c.fillStyle = g;
  c.fill();
  c.clip();
  const n = 11;
  for (let j = -n; j <= n; j++)
    for (let i = -n; i <= n; i++) {
      const [u, v] = [i / n, j / n];
      if (u * u + v * v > 0.86) continue;
      const done = j < 0 || (j === 0 && i < 0);
      const hot = live && done ? Math.max(0, 1 - Math.hypot(u, v) * 1.6) * 0.3 : 0;
      const x = X + u * RX;
      const y = Y + v * RY;
      const near = clamp(1 - Math.hypot(u, v) * 1.3);
      c.fillStyle = done ? `rgba(214,206,255,${0.3 + near * 0.55 + hot})` : `rgba(12,6,50,${0.42 - near * 0.2})`;
      c.fillRect(x - (RX / n) * 0.42, y - (RY / n) * 0.4, (RX / n) * 0.84, (RY / n) * 0.8);
    }
  c.restore();
  c.strokeStyle = 'rgba(200,190,255,0.7)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(X, Y, RX, RY, 0, 0.05, Math.PI - 0.05);
  c.stroke();
  // the beam, through the plate that carries the pattern
  const beam = (y0: number, y1: number, w0: number, w1: number, a: number) => {
    for (const [m, q] of [[1, 0.3], [0.62, 0.45], [0.26, 0.9]]) {
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(150,124,255,${a * q})`;
      poly(c, [[X - w0 * m, y0], [X + w0 * m, y0], [X + w1 * m, y1], [X - w1 * m, y1]]);
      c.fill();
      c.globalCompositeOperation = 'source-over';
    }
  };
  beam(0, 214, 62, 54, 0.5);
  beam(214, Y, 50, 11, 0.9);
  const py = 214;
  poly(c, [[X - 74, py - 13], [X + 74, py - 13], [X + 92, py + 13], [X - 92, py + 13]]);
  c.fillStyle = '#1b1157';
  c.fill();
  c.strokeStyle = 'rgba(206,196,255,0.85)';
  c.lineWidth = 1.6;
  c.stroke();
  for (let i = -5; i <= 5; i++)
    for (let j = 0; j < 3; j++) {
      if ((i * 7 + j * 5 + 70) % 3 === 0) continue;
      c.fillStyle = 'rgba(224,216,255,0.9)';
      c.fillRect(X + i * (11.5 + j * 1.3) - 4, py - 8.5 + j * 6.4, 8, 3.4);
    }
  const pulse = 0.92 + 0.08 * Math.sin(t * 2);
  if (live) {
    haze(c, X, Y, 520, 150, '#7a5cff', 0.7 * live);
    const r = prng(4);
    for (let i = 0; i < 54; i++) {
      // light thrown off the burning point, falling back to the wafer
      const a = -Math.PI * (0.06 + r() * 0.88);
      const u = r();
      const d = 40 + u * 230;
      const [x, y] = [X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.62 + u * u * 40];
      glow(c, x, y, 7 + r() * 12, '#b9a8ff', (1 - u) * live);
      c.fillStyle = `rgba(255,255,255,${(1 - u * 0.8) * live})`;
      circle(c, x, y, 0.8 + r() * 1.5);
      c.fill();
    }
  }
  glow(c, X, Y, 260, '#7a5cff', 0.75 * pulse);
  glow(c, X, Y, 90, '#cfc4ff', pulse);
  streak(c, X, Y, 330, 5, '#e8e2ff', 0.8 * pulse);
  c.fillStyle = '#fff';
  c.beginPath();
  c.ellipse(X, Y, 10, 5, 0, 0, TAU);
  c.fill();
}

/** A vault door standing a little open, and the light of what is behind it. */
function bank(c: Ctx, _k: number, t: number, live: number) {
  fill(c, 0, HZ, [[0, '#02130f'], [0.5, '#06362c'], [1, '#0d5a47']]);
  fill(c, HZ, 900, [[0, '#0a3b30'], [0.25, '#06211b'], [0.6, '#030f0c'], [1, '#020a08']]);
  // the hall: faint ledger lines
  c.fillStyle = 'rgba(190,220,170,0.055)';
  for (let y = 60; y < HZ; y += 42) c.fillRect(0, y, 1600, 1.2);
  const [X, Y, R] = [800, HZ - 124, 122];
  haze(c, X, Y, 560, 380, '#a8521c', 0.5);
  // the light it stands in front of
  const open = 22 + 46 * live;
  glow(c, X + open, Y, 340, '#ff9a2e', 0.75 + 0.25 * live);
  const gold = c.createRadialGradient(X + open, Y, 20, X + open, Y, R + 8);
  gold.addColorStop(0, '#fff6cf');
  gold.addColorStop(0.8, '#ffdf82');
  gold.addColorStop(1, '#ffb836');
  c.fillStyle = gold;
  circle(c, X + open, Y, R + 6);
  c.fill();
  haze(c, X + 40 + open, HZ + 14, 330 + open, 30, '#ff9d3a', 0.95);
  haze(c, X + 60 + open, HZ + 60, 460, 90, '#b5601c', 0.5 + 0.2 * live);
  // the door
  const d = c.createLinearGradient(X - R, Y - R, X + R, Y + R);
  d.addColorStop(0, '#2f7a5c');
  d.addColorStop(0.5, '#14493a');
  d.addColorStop(1, '#08251d');
  c.fillStyle = d;
  circle(c, X - 8, Y, R);
  c.fill();
  c.strokeStyle = 'rgba(255,224,150,0.85)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(X - 8, Y, R - 1, -1.35, 1.35);
  c.stroke();
  c.strokeStyle = 'rgba(160,220,180,0.4)';
  c.beginPath();
  c.arc(X - 8, Y, R - 1, 1.6, 4.6);
  c.stroke();
  for (const r of [R * 0.82, R * 0.56]) {
    c.strokeStyle = 'rgba(3,18,13,0.6)';
    c.lineWidth = 3;
    circle(c, X - 8, Y, r);
    c.stroke();
    c.strokeStyle = 'rgba(190,236,196,0.22)';
    c.lineWidth = 1;
    circle(c, X - 8, Y + 2, r);
    c.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    c.fillStyle = Math.cos(a) > 0.1 ? '#f2cf7c' : '#5fa585';
    circle(c, X - 8 + Math.cos(a) * R * 0.69, Y + Math.sin(a) * R * 0.69, 4.2);
    c.fill();
  }
  // its wheel, turning very slowly
  c.save();
  c.translate(X - 8, Y);
  c.rotate(t * 0.15 + 0.2 + live * 0.9);
  c.lineCap = 'round';
  for (const [w, col, off] of [[9, '#05201a', 2.5], [7, '#f0c765', 0]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      c.beginPath();
      c.moveTo(off, off);
      c.lineTo(Math.cos(a) * 45 + off, Math.sin(a) * 45 + off);
      c.stroke();
    }
  }
  c.fillStyle = '#ffe6a4';
  circle(c, 0, 0, 13);
  c.fill();
  for (let i = 0; i < 5; i++) {
    circle(c, Math.cos((i / 5) * TAU) * 46, Math.sin((i / 5) * TAU) * 46, 6.5);
    c.fill();
  }
  c.restore();
  const rand = prng(8);
  for (let i = 0; i < 26 + live * 60; i++) {
    const u = (rand() + t * 0.02) % 1;
    glow(c, X + 60 + (rand() - 0.2) * 420 * u, Y + 90 - u * 320 + rand() * 60, 5 + rand() * (7 + 9 * live), '#ffb84f', (0.7 + 0.3 * live) * Math.sin(Math.PI * u));
  }
}

/** Before sunrise: a windpump turning, a fence, one cow. */
function ranch(c: Ctx, _k: number, t: number, live: number) {
  fill(c, 0, HZ, [[0, '#37452f'], [0.32, '#77804a'], [0.64, '#c9b36b'], [0.86, '#f6d692'], [1, '#fff0c4']]);
  haze(c, 960, HZ, 700, 190, '#ffd18a', 0.55);
  // far hills
  for (const [base, amp, col, sd] of [[34, 20, '#a39a5e', 1.3], [14, 15, '#6b7146', 4.1]] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, HZ + 4);
    for (let x = 0; x <= 1600; x += 10) c.lineTo(x, HZ - base - amp * Math.sin(x / 210 + sd) - amp * 0.4 * Math.sin(x / 83 + sd * 2));
    c.lineTo(1600, HZ + 4);
    c.fill();
  }
  fill(c, HZ, 900, [[0, '#5d6436'], [0.1, '#3a4528'], [0.34, '#1a2216'], [0.62, '#0b100b'], [1, '#070a08']]);
  haze(c, 960, HZ + 8, 620, 26, '#ffdc9c', 0.5);
  const ink = '#141a10';
  if (live) {
    // the sun gets its edge over the hill, and the birds go up
    glow(c, 1010, HZ - 34, 420, '#ffc46a', 0.8 * live);
    c.fillStyle = '#fffbe6';
    c.beginPath();
    c.arc(1010, HZ - 18, 46, Math.PI * 1.02, Math.PI * 1.98);
    c.fill();
    const r = prng(12);
    c.strokeStyle = ink;
    c.lineCap = 'round';
    for (let i = 0; i < 17; i++) {
      const [x, y, q] = [560 + i * 13 + r() * 70, HZ - 130 - r() * 130 - i * 4, 4 + r() * 5];
      const flap = (r() - 0.35) * 6;
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(x - q, y - flap);
      c.quadraticCurveTo(x - q * 0.4, y - 2.4, x, y);
      c.quadraticCurveTo(x + q * 0.4, y - 2.4, x + q, y - flap);
      c.stroke();
    }
  }
  // the fence, running across
  c.strokeStyle = ink;
  c.lineWidth = 1.5;
  for (const dy of [8, 18, 28]) {
    c.beginPath();
    c.moveTo(0, HZ + dy);
    c.lineTo(1600, HZ + dy);
    c.stroke();
  }
  c.fillStyle = ink;
  for (let x = 26; x < 1600; x += 62) c.fillRect(x, HZ - 2, 5, 48);
  // the windpump
  const [X, B, T] = [842, HZ + 46, HZ - 268];
  c.lineWidth = 3.4;
  c.lineCap = 'round';
  const leg = (u: number, s: number) => X + s * lerp(40, 5, u);
  const yy = (u: number) => lerp(B, T, u);
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(leg(0, s), B);
    c.lineTo(leg(1, s), T);
    c.stroke();
  }
  c.lineWidth = 1.7;
  for (let i = 0; i < 6; i++) {
    const [u, v] = [i / 6, (i + 1) / 6];
    c.beginPath();
    c.moveTo(leg(u, -1), yy(u));
    c.lineTo(leg(v, 1), yy(v));
    c.moveTo(leg(u, 1), yy(u));
    c.lineTo(leg(v, -1), yy(v));
    c.moveTo(leg(v, -1), yy(v));
    c.lineTo(leg(v, 1), yy(v));
    c.stroke();
  }
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(X, T);
  c.lineTo(X + 78, T - 4);
  c.stroke();
  poly(c, [[X + 66, T - 10], [X + 112, T - 26], [X + 112, T + 18], [X + 66, T + 4]]);
  c.fill();
  c.save();
  c.translate(X - 4, T);
  c.rotate(t * 0.5 + 0.1);
  // turning; under the pointer it turns fast enough to blur
  const turns = live ? 9 : 1;
  for (let q = 0; q < turns; q++) {
    c.save();
    c.rotate((q / turns) * (TAU / 16) * 1.15);
    for (let i = 0; i < 16; i++) {
      c.rotate(TAU / 16);
      poly(c, [[-3.4, -20], [3.4, -20], [10, -62], [-7, -62]]);
      c.fillStyle = `rgba(20,26,16,${live ? 0.17 : 0.82 + 0.18 * (i % 2)})`;
      c.fill();
    }
    c.restore();
  }
  c.strokeStyle = ink;
  c.lineWidth = 2;
  circle(c, 0, 0, 48);
  c.stroke();
  c.fillStyle = ink;
  circle(c, 0, 0, 8);
  c.fill();
  c.restore();
  // cows
  for (const [x, y, s, h, p] of [[744, HZ + 66, 0.94, 1, 0.2], [1010, HZ + 40, 0.62, 0.9, 0.5], [512, HZ + 44, 0.66, 0.1, 0.1], [1130, HZ + 34, 0.5, 1, 0.8]] as const) {
    c.save();
    c.translate(x, y);
    c.scale(x > 1000 ? -s : s, s);
    c.fillStyle = '#11160d';
    steerSide(c, { phase: p, amp: 0, head: h + Math.sin(t * 0.7) * 0.03, horn: 0.22 });
    c.restore();
  }
}

/** Leaving: a freighter lifting off a runway at night, its lights on. */
function after(c: Ctx, _k: number, t: number, live: number) {
  fill(c, 0, HZ, [[0, '#020d18'], [0.5, '#06303f'], [0.85, '#10606a'], [1, '#2a8f90']]);
  fill(c, HZ, 900, [[0, '#072a33'], [0.2, '#041820'], [0.6, '#020b10'], [1, '#02080c']]);
  const rand = prng(21);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(210,240,245,${0.1 + rand() * 0.45})`;
    circle(c, rand() * 1600, rand() ** 1.3 * 380, 0.5 + rand() * 0.9);
    c.fill();
  }
  haze(c, 800, HZ, 800, 130, '#4fd0c8', 0.4);
  // a town along the horizon
  for (let i = 0; i < 130; i++) {
    const [x, y] = [rand() * 1600, HZ - 1 - rand() * 5];
    glow(c, x, y, 4 + rand() * 6, '#ff9a3c', 0.4 + rand() * 0.4);
    c.fillStyle = rand() < 0.7 ? '#ffcf8a' : '#fff3dc';
    circle(c, x, y, 0.8 + rand() * 0.5);
    c.fill();
  }
  // the runway's lights, meeting at the horizon
  for (let i = 0; i < 22; i++) {
    const z = 1 + i * 0.62 - ((t * 0.4) % 0.62);
    if (z < 0.6) continue;
    const y = HZ + 5 + 260 / z;
    const s = 1 / z;
    for (const side of [-1, 1]) {
      const x = 800 + side * 230 * s;
      glow(c, x, y, 5 + 30 * s, '#ffb24a', 0.95);
      c.fillStyle = '#fff0d0';
      circle(c, x, y, 0.8 + 3.2 * s);
      c.fill();
    }
    glow(c, 800, y, 3 + 14 * s, '#e8fbff', 0.6);
  }
  // the aircraft, coming at us
  const [X, Y] = [800, 342 - 44 * live + Math.sin(t * 0.5) * 3];
  if (live) {
    haze(c, X, Y + 60, 420, 210, '#58d8d0', 0.5 * live);
    haze(c, X, HZ + 60, 300, 60, '#d8fff8', 0.6 * live);
  }
  const body = '#03141c';
  c.fillStyle = body;
  poly(c, [[X - 7, Y - 20], [X - 2.5, Y - 104], [X + 2.5, Y - 104], [X + 7, Y - 20]]);
  c.fill();
  for (const s of [-1, 1]) {
    poly(c, [[X + s * 10, Y + 14], [X + s * 14, Y + 1], [X + s * 246, Y - 33], [X + s * 246, Y - 30], [X + s * 60, Y + 13]]);
    c.fill();
    poly(c, [[X + s * 6, Y - 22], [X + s * 84, Y - 34], [X + s * 84, Y - 31], [X + s * 8, Y - 14]]);
    c.fill();
    for (const ex of [70, 134]) {
      const ey = Y + 17 - ex * 0.135;
      c.fillStyle = '#072631';
      circle(c, X + s * ex, ey, 12.5);
      c.fill();
      c.strokeStyle = 'rgba(150,235,232,0.6)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(X + s * ex, ey, 12, Math.PI * 1.05, Math.PI * 1.95);
      c.stroke();
      c.fillStyle = body;
    }
    c.strokeStyle = 'rgba(150,235,232,0.5)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(X + s * 30, Y - 1.5);
    c.lineTo(X + s * 246, Y - 33);
    c.stroke();
    glow(c, X + s * 246, Y - 32, 22, s < 0 ? '#ff5a4a' : '#5dffa0', 1);
  }
  c.fillStyle = '#05202a';
  circle(c, X, Y, 31);
  c.fill();
  c.strokeStyle = 'rgba(160,240,236,0.75)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(X, Y, 30.4, Math.PI * 1.04, Math.PI * 1.96);
  c.stroke();
  // its windows
  c.fillStyle = '#bff5ee';
  poly(c, [[X - 15, Y - 12], [X - 11, Y - 18], [X + 11, Y - 18], [X + 15, Y - 12]]);
  c.globalAlpha = 0.8;
  c.fill();
  c.globalAlpha = 1;
  for (const [x, r] of [[-23, 1], [23, 1], [0, 0.6]]) {
    glow(c, X + x, Y + 20, (130 + 150 * live) * r, '#bff0ea', 0.7);
    glow(c, X + x, Y + 20, 44 * r, '#ffffff', 1);
    streak(c, X + x, Y + 20, 130 * r, 3, '#ffffff', 0.55);
  }
  haze(c, X, HZ + 26, 190, 20, '#cffff6', 0.5);
}

/** Full day: the one bright scene. A sun, the air throwing its blue about, somebody looking up. */
function sky(c: Ctx, _k: number, t: number, live: number) {
  fill(c, 0, HZ + 60, [[0, '#0b3fae'], [0.34, '#2478e2'], [0.7, '#6db8fa'], [1, '#d9f0ff']]);
  const [X, Y] = [866, 168];
  glow(c, X, Y, 620, '#8fd0ff', 0.5);
  // the light, scattered: rings of blue going out from it
  const rand = prng(5);
  for (let i = 0; i < 150 + 190 * live; i++) {
    const a = rand() * TAU;
    const u = (rand() + t * 0.012) % 1;
    const r = 70 + u * 620;
    const x = X + Math.cos(a) * r;
    const y = Y + Math.sin(a) * r * 0.82;
    if (y > HZ - 20) continue;
    const q = 2.5 + rand() * 9;
    c.fillStyle = `rgba(${rand() < 0.6 ? '190,228,255' : '70,140,255'},${0.34 * Math.sin(Math.PI * u) * (0.4 + rand() * 0.6)})`;
    circle(c, x, y, q);
    c.fill();
  }
  glow(c, X, Y, 230, '#ffffff', 0.85);
  c.fillStyle = '#fffdf2';
  circle(c, X, Y, 38);
  c.fill();
  // low cloud
  for (const [x, y, w] of [[560, 452, 210], [690, 470, 150], [1010, 440, 240], [1150, 462, 170], [250, 466, 200], [1420, 456, 190]] as const) haze(c, x, y, w, 30, '#ffffff', 0.34);
  // the hill
  const top = (x: number) => HZ - 1 - 28 * Math.exp(-(((x - 770) / 330) ** 2));
  const g = c.createLinearGradient(0, HZ - 30, 0, 900);
  for (const [u, col] of [[0, '#2b6b86'], [0.12, '#174a6a'], [0.4, '#0a2442'], [0.7, '#061428'], [1, '#040d1c']] as const) g.addColorStop(u, col);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, 900);
  for (let x = 0; x <= 1600; x += 8) c.lineTo(x, top(x));
  c.lineTo(1600, 900);
  c.fill();
  c.strokeStyle = 'rgba(214,242,255,0.6)';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let x = 0; x <= 1600; x += 8) c.lineTo(x, top(x));
  c.stroke();
  // somebody, and their kite
  const [kx, ky] = [628 - 34 * live, 318 - 62 * live];
  const [hx, hy] = [752, top(768) - 53];
  c.strokeStyle = 'rgba(240,250,255,0.75)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(hx, hy);
  c.quadraticCurveTo(lerp(hx, kx, 0.4), lerp(hy, ky, 0.4) + 34, kx, ky);
  c.stroke();
  c.save();
  c.translate(kx, ky);
  c.rotate(-0.42 - 0.2 * live + Math.sin(t) * 0.04);
  c.strokeStyle = '#ffd9b0';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 44);
  for (let i = 1; i <= 30; i++) c.lineTo(Math.sin(i * 0.42 + t) * (3 + i * (0.5 + live * 0.35)) , 44 + i * 4.4);
  c.stroke();
  for (const [pts, col] of [
    [[[0, -52], [-31, -12], [0, -12]], '#ff7a4a'],
    [[[0, -52], [31, -12], [0, -12]], '#ffb056'],
    [[[-31, -12], [0, 46], [0, -12]], '#e8492f'],
    [[[31, -12], [0, 46], [0, -12]], '#ff7a4a'],
  ] as [number[][], string][]) {
    poly(c, pts);
    c.fillStyle = col;
    c.fill();
  }
  c.restore();
  c.save();
  c.translate(768, top(768) + 1);
  c.fillStyle = '#0a2748';
  c.strokeStyle = '#0a2748';
  c.lineCap = 'round';
  c.lineWidth = 6.5;
  c.beginPath();
  c.moveTo(-5, 0);
  c.lineTo(-3, -24);
  c.moveTo(6, 0);
  c.lineTo(3, -24);
  c.stroke();
  rr(c, -9, -54, 18, 34, 8);
  c.fill();
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-5, -46);
  c.lineTo(hx - 768, hy - top(768));
  c.moveTo(6, -46);
  c.lineTo(10, -26);
  c.stroke();
  circle(c, -1, -64, 9);
  c.fill();
  c.restore();
}

const painters: Record<SceneName, (c: Ctx, k: number, t: number, live: number) => void> = { cattle, chip, bank, ranch, after, sky };

const made = new Map<string, HTMLCanvasElement>();
/**
 * A whole scene at `k` pixels a unit. `live` is how awake it is: 0 in its gentle loop, 1 under the
 * pointer. The same scene at the same size is painted once.
 */
export function scene(name: SceneName, k: number, live = 0, t = 3): HTMLCanvasElement {
  const key = `${name}-${k.toFixed(3)}-${live}-${t}`;
  let cv = made.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = Math.round(1600 * k);
    cv.height = Math.round(900 * k);
    const c = cv.getContext('2d')!;
    c.setTransform(k, 0, 0, k, 0, 0);
    painters[name](c, k, t, live);
    if (name !== 'cattle') {
      c.setTransform(k, 0, 0, k, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      air.grain(c, { k, life: 0, intensity: 0.3 });
    }
    made.set(key, cv);
  }
  return cv;
}

/** The film's grain over a page drawn at two pixels a unit: it also keeps a long fade into the dark from showing its steps. */
export function grain(c: Ctx) {
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  air.grain(c, { k: 2, life: 0, intensity: 0.3 });
}

export { clamp, ease, lerp, rgba };
