/**
 * Lumen range test: a cattle drive at dusk. Everything is a silhouette against the last of
 * the light; the dust is what glows. Seen from the side, low, with the herd walking to the
 * right and the land sliding by.
 */
import { circle, clamp, H, hexMix, lerp, mixHex, prng, rgba, rr, seg, TAU, W, type Ctx } from '../canvas';
import { cowAt, DRIVE, duskAt, HERD, lanternAt, riderAt, RIDERS, starsAt, sunAt } from '../shots';
import type { Painter } from '../types';
import { glow, grain, haze, streak } from './kit';

const HZ = 462; // the horizon
const SUN_X = 1010;
const SPAN = 1240; // the herd, tail to lead, in stage units at depth 0.5
/**
 * The camera is low: about as high as a steer's back. So every back in the herd, near or far,
 * sits on the horizon, and horns, heads and riders stand up into the sky. That is what lets a
 * herd of dark animals be read at all: they are cut out against the light.
 */
const EYE = 74;
/** The Lumen herd is smaller than the beat sheet's: silhouettes need air between them. */
const HEAD = 54;

/** Where something in the herd stands on the stage. `across` -1 is the far side, +1 the near side. */
function place(along: number, across: number, t: number) {
  const q = clamp((across + 1.3) / 2.6);
  const scale = lerp(0.4, 1.5, q ** 1.5);
  const x = 800 + lerp(-70, 50, seg(t, 0, 16)) + (along - 0.52) * SPAN * lerp(0.56, 1.16, q);
  const y = HZ + EYE * scale;
  return { x, y, scale, q };
}

interface Light {
  d: number;
  /** 1 while the sun is up, 0 once it has gone. */
  up: number;
  /** The colour of the light that catches edges. */
  rim: string;
  rimA: number;
}

/** A longhorn steer in profile, facing right. Drawn around (0,0) = the ground under its middle, 100 long. */
function steer(c: Ctx, x: number, y: number, s: number, stride: number, fill: string, light: Light, near: number) {
  const a = stride * TAU;
  const bob = 1.6 * Math.sin(a * 2);
  const nod = 2.2 * Math.sin(a * 2 + 0.8);
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = fill;
  c.strokeStyle = fill;
  // legs: diagonal pairs together
  const leg = (lx: number, ph: number) => {
    const sw = 9 * Math.sin(a + ph);
    const lift = Math.max(0, Math.cos(a + ph)) * 3.5;
    c.beginPath();
    c.moveTo(lx - 4.2, -30 + bob);
    c.lineTo(lx + 4.2, -30 + bob);
    c.lineTo(lx + sw + 2.6, -lift);
    c.lineTo(lx + sw - 2.6, -lift);
    c.closePath();
    c.fill();
  };
  leg(-37, 0);
  leg(-29, Math.PI);
  leg(29, Math.PI);
  leg(37, 0);
  // tail
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-49, -60 + bob);
  c.quadraticCurveTo(-58, -50 + bob, -56 + 3 * Math.sin(a), -27);
  c.stroke();
  // body, neck and the head carried low
  const body = () => {
    c.beginPath();
    c.moveTo(-46, -29 + bob);
    c.bezierCurveTo(-55, -44 + bob, -53, -66 + bob, -40, -68 + bob);
    c.bezierCurveTo(-20, -71 + bob, 0, -66 + bob, 18, -70 + bob);
    c.bezierCurveTo(28, -77 + bob, 39, -73 + bob, 45, -65 + bob);
    c.bezierCurveTo(53, -62 + bob, 60, -62 + nod, 68, -58 + nod);
    c.lineTo(85, -45 + nod);
    c.lineTo(83, -36 + nod);
    c.lineTo(71, -36 + nod);
    c.bezierCurveTo(62, -38 + nod, 55, -33 + bob, 48, -27 + bob);
    c.bezierCurveTo(38, -22 + bob, 8, -22 + bob, -20, -25 + bob);
    c.closePath();
  };
  body();
  c.fill();
  // horns: the long sweep that makes it a longhorn
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(67, -58 + nod);
  c.quadraticCurveTo(80, -60 + nod, 86, -77 + nod);
  c.moveTo(64, -59 + nod);
  c.quadraticCurveTo(54, -64 + nod, 52, -81 + nod);
  c.stroke();
  // the light catches its back, its horns and its face
  if (light.rimA > 0.01) {
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(light.rim, light.rimA * lerp(0.55, 1, near));
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-41, -68 + bob);
    c.bezierCurveTo(-20, -71 + bob, 0, -66 + bob, 18, -70 + bob);
    c.bezierCurveTo(28, -77 + bob, 39, -73 + bob, 45, -65 + bob);
    c.bezierCurveTo(53, -62 + bob, 60, -62 + nod, 68, -58 + nod);
    c.lineTo(85, -45 + nod);
    c.stroke();
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(67, -58 + nod);
    c.quadraticCurveTo(80, -60 + nod, 86, -77 + nod);
    c.moveTo(64, -59 + nod);
    c.quadraticCurveTo(54, -64 + nod, 52, -81 + nod);
    c.stroke();
  }
  c.restore();
}

/** A rider in profile: a horse, and a simple figure whose hat does the talking. */
function rider(c: Ctx, x: number, y: number, s: number, stride: number, fill: string, light: Light, near: number) {
  const a = stride * TAU;
  const bob = 2.2 * Math.sin(a * 2);
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = fill;
  c.strokeStyle = fill;
  c.lineCap = 'round';
  const leg = (lx: number, ph: number) => {
    const sw = 13 * Math.sin(a + ph);
    const lift = Math.max(0, Math.cos(a + ph)) * 5;
    c.beginPath();
    c.moveTo(lx - 4, -50 + bob);
    c.lineTo(lx + 4, -50 + bob);
    c.lineTo(lx + sw * 0.4 + 3, -24);
    c.lineTo(lx + sw + 2.2, -lift);
    c.lineTo(lx + sw - 2.2, -lift);
    c.lineTo(lx + sw * 0.4 - 3, -24);
    c.closePath();
    c.fill();
  };
  leg(-38, 0);
  leg(-30, Math.PI);
  leg(34, Math.PI);
  leg(42, 0);
  // tail
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-50, -80 + bob);
  c.quadraticCurveTo(-66, -70 + bob, -64 + 4 * Math.sin(a), -40);
  c.stroke();
  // the horse
  const horse = () => {
    c.beginPath();
    c.moveTo(-48, -48 + bob);
    c.bezierCurveTo(-57, -62 + bob, -52, -82 + bob, -37, -84 + bob);
    c.bezierCurveTo(-12, -87 + bob, 12, -82 + bob, 32, -86 + bob);
    c.bezierCurveTo(42, -92 + bob, 50, -112 + bob, 60, -124 + bob);
    c.lineTo(64, -132 + bob);
    c.lineTo(69, -124 + bob);
    c.lineTo(90, -106 + bob);
    c.lineTo(86, -97 + bob);
    c.lineTo(72, -102 + bob);
    c.bezierCurveTo(64, -92 + bob, 60, -74 + bob, 54, -60 + bob);
    c.bezierCurveTo(44, -44 + bob, -18, -42 + bob, -48, -48 + bob);
    c.closePath();
  };
  horse();
  c.fill();
  // the rider: leg, body, arm to the reins, head, hat
  const ry = bob * 1.2;
  c.lineWidth = 6.4;
  c.beginPath();
  c.moveTo(2, -90 + ry);
  c.lineTo(11, -58 + ry);
  c.lineTo(19, -57 + ry);
  c.stroke();
  c.beginPath();
  c.moveTo(-10, -86 + ry);
  c.lineTo(9, -86 + ry);
  c.lineTo(12, -121 + ry);
  c.quadraticCurveTo(2, -128 + ry, -7, -122 + ry);
  c.closePath();
  c.fill();
  c.lineWidth = 4.4;
  c.beginPath();
  c.moveTo(8, -116 + ry);
  c.lineTo(22, -102 + ry);
  c.lineTo(36, -100 + ry);
  c.stroke();
  circle(c, 3, -133 + ry, 7.6);
  c.fill();
  const hat = () => {
    c.beginPath();
    c.ellipse(3, -139 + ry, 19, 3.8, -0.05, 0, TAU);
    c.fill();
    rr(c, -5, -153 + ry, 16, 14, 5);
    c.fill();
  };
  hat();
  if (light.rimA > 0.01) {
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(light.rim, light.rimA * lerp(0.5, 1, near));
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-37, -84 + bob);
    c.bezierCurveTo(-12, -87 + bob, 12, -82 + bob, 32, -86 + bob);
    c.bezierCurveTo(42, -92 + bob, 50, -112 + bob, 60, -124 + bob);
    c.moveTo(69, -124 + bob);
    c.lineTo(90, -106 + bob);
    c.stroke();
    // the hat brim and the shoulder are the brightest edges in the shot
    c.strokeStyle = rgba(light.rim, Math.min(1, light.rimA * 1.5));
    c.beginPath();
    c.moveTo(-15, -140 + ry);
    c.quadraticCurveTo(3, -144 + ry, 22, -140 + ry);
    c.moveTo(-3, -153 + ry);
    c.lineTo(9, -153 + ry);
    c.moveTo(12, -121 + ry);
    c.lineTo(10, -100 + ry);
    c.stroke();
  }
  c.restore();
}

/** The chuck wagon, out ahead of the herd: a hooped canvas top that holds the light, and a lantern. */
function wagon(c: Ctx, x: number, y: number, s: number, t: number, fill: string, light: Light, lantern: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = fill;
  c.strokeStyle = fill;
  // the team
  for (const mx of [86, 122]) {
    const a = (t * DRIVE.stride * 1.1 + mx) * TAU;
    for (const lx of [-13, 13]) {
      c.beginPath();
      c.moveTo(mx + lx - 3, -34);
      c.lineTo(mx + lx + 3, -34);
      c.lineTo(mx + lx + 8 * Math.sin(a + lx) + 2, 0);
      c.lineTo(mx + lx + 8 * Math.sin(a + lx) - 2, 0);
      c.fill();
    }
    rr(c, mx - 20, -60, 40, 28, 10);
    c.fill();
    c.beginPath();
    c.moveTo(mx + 12, -56);
    c.lineTo(mx + 26, -76);
    c.lineTo(mx + 36, -62);
    c.lineTo(mx + 22, -44);
    c.fill();
  }
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(46, -44);
  c.lineTo(140, -50);
  c.stroke();
  // the bed and the canvas
  rr(c, -58, -62, 108, 26, 4);
  c.fill();
  c.fillStyle = mixHex('#6A4FA8', '#2A2060', light.d);
  c.beginPath();
  c.moveTo(-56, -60);
  c.bezierCurveTo(-58, -118, -30, -124, -4, -124);
  c.bezierCurveTo(26, -124, 42, -112, 44, -60);
  c.closePath();
  c.fill();
  c.strokeStyle = rgba(light.rim, light.rimA);
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-56, -64);
  c.bezierCurveTo(-58, -118, -30, -124, -4, -124);
  c.bezierCurveTo(26, -124, 42, -112, 44, -64);
  c.stroke();
  c.globalCompositeOperation = 'source-over';
  // wheels
  c.strokeStyle = fill;
  c.lineWidth = 5;
  for (const [wx, r] of [[-34, 26], [26, 21]]) {
    circle(c, wx, -r, r);
    c.stroke();
    c.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const an = t * 1.6 + (i * Math.PI) / 4;
      c.beginPath();
      c.moveTo(wx - Math.cos(an) * r, -r - Math.sin(an) * r);
      c.lineTo(wx + Math.cos(an) * r, -r + Math.sin(an) * r);
      c.stroke();
    }
    c.lineWidth = 5;
  }
  // the driver, hatted
  c.fillStyle = fill;
  rr(c, 40, -92, 14, 32, 5);
  c.fill();
  circle(c, 48, -99, 6.4);
  c.fill();
  c.beginPath();
  c.ellipse(48, -104, 15, 3.2, 0, 0, TAU);
  c.fill();
  c.restore();
  if (lantern > 0.01) {
    const lx = x + 62 * s;
    const ly = y - 84 * s;
    glow(c, lx, ly, 260 * s, '#FF9A3E', 0.5 * lantern);
    glow(c, lx, ly, 90 * s, '#FFC66B', 0.9 * lantern);
    glow(c, lx, ly, 26 * s, '#FFF2D8', lantern);
    // the light it throws on the ground
    streak(c, lx, y + 4 * s, 300 * s, 26 * s, '#FF9A3E', 0.4 * lantern);
  }
}

/** Flat-topped hills on the horizon. `seed` picks the skyline; `shift` slides it. */
function skyline(c: Ctx, seed: number, shift: number, base: number, height: number, fill: string, rim: string, rimA: number) {
  const rand = prng(seed);
  const period = 2600;
  const tops: [number, number][] = [];
  c.beginPath();
  c.moveTo(-50, base);
  for (let pass = 0; pass < 2; pass++) {
    const r2 = pass === 0 ? rand : prng(seed);
    let x = pass * period;
    while (x < (pass + 1) * period) {
      const w = 200 + r2() * 380;
      const h = height * (0.4 + r2() * 0.6);
      const gap = 40 + r2() * 220;
      const sx = x - shift;
      c.lineTo(sx, base);
      c.lineTo(sx + h * 0.9, base - h);
      c.lineTo(sx + w - h * 0.7, base - h);
      c.lineTo(sx + w + h * 0.5, base);
      tops.push([sx + h * 0.9, base - h], [sx + w - h * 0.7, base - h]);
      x += w + gap;
    }
  }
  c.lineTo(W + 50, base);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (rimA > 0.01) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(rim, rimA);
    c.lineWidth = 1.6;
    c.beginPath();
    for (let i = 0; i < tops.length; i += 2) {
      c.moveTo(tops[i][0], tops[i][1]);
      c.lineTo(tops[i + 1][0], tops[i + 1][1]);
    }
    c.stroke();
    c.restore();
  }
}

export const drive: Painter = (c, env) => {
  const t = env.t;
  const d = duskAt(t);
  const sun = sunAt(t);
  const up = clamp(sun * 0.7 + 0.5);
  const lantern = lanternAt(t);
  const stars = starsAt(t);
  const travel = t * DRIVE.speed * SPAN;
  const light: Light = { d, up, rim: hexMix('#FFC070', '#E0709A', d * 1.3, 12), rimA: lerp(0.16, 0.95, up) };

  // ---- the sky
  const sky = c.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, mixHex('#141046', '#05041A', d));
  sky.addColorStop(0.42, mixHex('#3A2A84', '#110D38', d));
  sky.addColorStop(0.72, mixHex('#A6508E', '#3A2270', d));
  sky.addColorStop(0.9, mixHex('#F08658', '#A04478', d));
  sky.addColorStop(1, mixHex('#FFC878', '#F08A62', d));
  c.fillStyle = sky;
  c.fillRect(0, 0, W, HZ + 2);
  if (stars > 0.01) {
    const rand = prng(21);
    for (let i = 0; i < 130; i++) {
      const x = rand() * W;
      const y = rand() ** 1.5 * 330;
      const tw = 0.7 + 0.3 * Math.sin(t * (0.5 + rand()) + i);
      c.fillStyle = rgba('#E6DEFF', stars * tw * (0.3 + rand() * 0.7) * (1 - y / 380));
      circle(c, x, y, 0.7 + rand() * 1.1);
      c.fill();
    }
  }
  // the sun and its glow; then the afterglow it leaves along the horizon
  const sy = HZ - sun * 118;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, HZ);
  c.clip();
  glow(c, SUN_X, sy, 760, '#FF7A3E', 0.55 * clamp(up + 0.2));
  glow(c, SUN_X, sy, 330, '#FFB45C', 0.8 * clamp(up + 0.1));
  const disc = c.createRadialGradient(SUN_X, sy, 0, SUN_X, sy, 50);
  disc.addColorStop(0, '#FFFBEA');
  disc.addColorStop(0.75, mixHex('#FFE9B0', '#FFB884', clamp(1 - sun)));
  disc.addColorStop(1, mixHex('#FFD28A', '#FF8E66', clamp(1 - sun)));
  c.fillStyle = disc;
  circle(c, SUN_X, sy, 50);
  c.fill();
  glow(c, SUN_X, sy, 120, '#FFF2D8', 0.7 * up);
  c.restore();
  streak(c, SUN_X, HZ, 1500, 110, hexMix('#FF8A4A', '#C24A7A', d, 12), lerp(0.4, 0.62, up));
  streak(c, SUN_X, HZ - 4, 620, 34, '#FFD08A', 0.75 * up);
  // long thin clouds, lit from underneath
  {
    const rand = prng(5);
    for (let i = 0; i < 9; i++) {
      const y = 120 + rand() * 250;
      const w = 260 + rand() * 520;
      const x = ((rand() * 2200 + t * (3 + rand() * 5)) % 2400) - 400;
      const warm = clamp(1 - Math.abs(y - 330) / 260);
      c.save();
      c.globalAlpha = 0.5;
      streak(c, x, y, w, 9 + rand() * 9, hexMix('#3A2470', '#120E3A', d, 12), 1);
      c.restore();
      streak(c, x + 30, y + 7, w * 0.9, 6 + rand() * 5, hexMix('#FF9A6A', '#E0607A', d, 12), (0.2 + 0.5 * warm) * lerp(0.35, 1, up));
    }
  }

  // ---- the far country: two skylines, hazier with distance
  skyline(c, 31, travel * 0.035 + 300, HZ + 1, 70, mixHex('#8A4A7A', '#3A2468', d), light.rim, 0.45 * light.rimA);
  skyline(c, 47, travel * 0.08 + 900, HZ + 2, 34, mixHex('#5E3270', '#241650', d), light.rim, 0.3 * light.rimA);

  // ---- the plain
  const ground = c.createLinearGradient(0, HZ, 0, H);
  ground.addColorStop(0, mixHex('#B45A6E', '#4A2A6C', d));
  ground.addColorStop(0.06, mixHex('#7A3E72', '#2E1C58', d));
  ground.addColorStop(0.2, mixHex('#3A2362', '#1A123E', d));
  ground.addColorStop(0.5, '#0E0B28');
  ground.addColorStop(1, '#06051A');
  c.fillStyle = ground;
  c.fillRect(0, HZ, W, H - HZ);
  // the low sun rakes across it
  streak(c, SUN_X, HZ + 40, 1100, 110, '#FF8A4A', 0.34 * up);
  streak(c, SUN_X, HZ + 8, 1400, 22, '#FFC27A', 0.5 * up);
  // scrub and stones, sliding by faster the nearer they are
  {
    const rand = prng(140);
    for (let i = 0; i < 150; i++) {
      const q = rand();
      const sc = lerp(0.3, 1.5, q ** 1.5);
      const y = HZ + EYE * sc + 4;
      const x = ((((rand() * 2400 - travel * lerp(0.56, 1.3, q)) % 2400) + 2400) % 2400) - 400;
      const w = (8 + rand() * 20) * sc;
      const h = (4 + rand() * 9) * sc;
      c.fillStyle = mixHex('#2A1A52', '#0A0820', q);
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x - w * 0.4, y - h * 2, x, y - h * 0.6);
      c.quadraticCurveTo(x + w * 0.5, y - h * 1.7, x + w, y);
      c.fill();
      if (light.rimA > 0.2) {
        c.strokeStyle = rgba(light.rim, 0.3 * light.rimA * q);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x - w * 0.4, y - h * 1.2);
        c.quadraticCurveTo(x - w * 0.1, y - h * 1.3, x, y - h * 0.6);
        c.stroke();
      }
    }
  }

  // ---- the herd, the riders and the wagon, far to near, with dust between them
  type Item = { q: number; draw: () => void };
  const items: Item[] = [];
  // far animals stand in lit dust and take its colour; near ones are almost black
  const tone = (q: number) => mixHex(mixHex('#A0506E', '#3A2466', clamp(d * 1.2)), '#0A0820', clamp(q * 1.25) ** 0.6);
  HERD.slice(0, HEAD).forEach((cow, i) => {
    const at = cowAt(i, t);
    const p = place(at.along, at.across, t);
    items.push({ q: p.q, draw: () => steer(c, p.x, p.y, p.scale * cow.size * 0.92, at.stride, tone(p.q), light, p.q) });
  });
  RIDERS.forEach((_, i) => {
    const at = riderAt(i, t);
    const p = place(at.along, at.across, t);
    items.push({ q: p.q + 0.001, draw: () => rider(c, p.x, p.y, p.scale * 0.98, at.stride, tone(p.q), light, p.q) });
  });
  {
    const p = place(1.2, -0.25, t);
    items.push({ q: p.q, draw: () => wagon(c, p.x, p.y, p.scale * 0.95, t, tone(p.q), light, lantern) });
  }
  items.sort((a, b) => a.q - b.q);

  // dust: kicked up along the herd, left behind it, lit from behind by the sun
  const dustColor = hexMix('#FF9E52', '#9A5E9E', d * 1.25, 12);
  const dustA = lerp(0.3, 1, up);
  // a bank of lit dust hangs over the whole herd: it is what the far animals are seen against
  {
    const mid = place(0.42, 0, t);
    streak(c, mid.x, HZ - 6, 980, 120, dustColor, 0.5 * dustA);
    streak(c, mid.x - 200, HZ - 30, 760, 70, dustColor, 0.3 * dustA);
  }
  const dust = (q0: number, q1: number, seed: number, n: number) => {
    const rand = prng(seed);
    for (let i = 0; i < n; i++) {
      const life = 4 + rand() * 3;
      const u = ((t + rand() * life) % life) / life;
      const along = rand() ** 1.4 * 1.02 - 0.1;
      const across = lerp(q0, q1, rand()) * 2.6 - 1.3;
      const p = place(along - u * 0.1, across, t);
      const r = (80 + 150 * u) * p.scale;
      const a = 0.2 * Math.sin(Math.PI * u) ** 0.9 * (1 - Math.max(0, along) * 0.5) * dustA;
      // nearer the sun, the dust burns brighter
      const toward = clamp(1 - Math.abs(p.x - SUN_X) / 900);
      haze(c, p.x, p.y - 30 * p.scale - 70 * u * p.scale, r * 1.5, r * 0.8, dustColor, a * (0.55 + 0.9 * toward));
    }
  };
  const bands = 6;
  let k = 0;
  for (let b = 0; b < bands; b++) {
    dust(b / bands, (b + 1) / bands, 600 + b, 10);
    while (k < items.length && items[k].q <= (b + 1) / bands) items[k++].draw();
  }
  // the plume the whole herd leaves behind, off to the left
  for (let i = 0; i < 7; i++) {
    const p = place(-0.12 - i * 0.07, 0.1, t);
    haze(c, p.x, p.y - 60 - i * 16, 260 + i * 60, 150 + i * 30, dustColor, 0.12 * dustA * (1 - i / 9));
  }

  // ---- foreground grass, close and dark, sliding fastest
  {
    const rand = prng(900);
    c.fillStyle = '#04031A';
    for (let i = 0; i < 90; i++) {
      const x = ((((rand() * 2200 - travel * 1.7) % 2200) + 2200) % 2200) - 300;
      const y = 660 + rand() * 40;
      const h = 30 + rand() * 70;
      const lean = (rand() - 0.5) * 30 + 5 * Math.sin(t * 0.8 + i);
      c.beginPath();
      c.moveTo(x - 5, y);
      c.quadraticCurveTo(x + lean * 0.4, y - h * 0.6, x + lean, y - h);
      c.quadraticCurveTo(x + lean * 0.5, y - h * 0.5, x + 5, y);
      c.fill();
    }
  }

  grain(c, env);
};
