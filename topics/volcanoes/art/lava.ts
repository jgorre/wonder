/**
 * volcanoes: Hawaii at dusk. A low black slope, the sea, and a river of lava running quietly
 * down to it; where they meet, steam.
 */
import { cached, clamp, offscreen, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { C, light, sky } from '../look';
import type { AshTone } from './puffs';
import { putPuff } from './puffs';

const DUSK = ['#050b1c', '#0f2146', '#2a4a7e', '#8ea3c2'];
const SEA = 338;
const PLUME: AshTone = { name: 'dusk-steam', lit: '#eef2f8', mid: '#8a9dbb', dark: '#3d4c68', sun: [-0.2, 0.9] };

/** The river's middle, and half its width, from the vent down to the sea. */
const COURSE: [number, number, number][] = [
  [1236, 292, 1.6], [1130, 312, 2.6], [1166, 334, 4], [1010, 360, 6], [850, 384, 8.5],
  [896, 420, 12], [700, 452, 16], [520, 486, 20], [396, 516, 24], [300, 546, 28],
];
/** The river, sampled finely: where it is, which way it runs, how wide. */
const river = (() => {
  const out: { x: number; y: number; w: number; nx: number; ny: number }[] = [];
  const P = COURSE;
  const at = (i: number) => P[clamp(i, 0, P.length - 1)];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 16; k++) {
      const u = k / 16, u2 = u * u, u3 = u2 * u;
      const cr = (j: number) => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u3);
      out.push({ x: cr(0), y: cr(1), w: cr(2), nx: 0, ny: 0 });
    }
  }
  const last = P[P.length - 1];
  out.push({ x: last[0], y: last[1], w: last[2], nx: 0, ny: 0 });
  out.forEach((p, i) => {
    const q = out[Math.min(out.length - 1, i + 1)], o = out[Math.max(0, i - 1)];
    const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1;
    p.nx = -dy / l;
    p.ny = dx / l;
  });
  return out;
})();

function ribbon(c: Ctx, k: number) {
  c.beginPath();
  for (const p of river) c.lineTo(p.x + p.nx * p.w * k, p.y + p.ny * p.w * k * 0.62);
  for (let i = river.length - 1; i >= 0; i--) {
    const p = river[i];
    c.lineTo(p.x - p.nx * p.w * k, p.y - p.ny * p.w * k * 0.62);
  }
  c.closePath();
}

/** The shore: the land's edge from the horizon down to the bottom of the picture. */
const SHORE: [number, number][] = [
  [392, SEA], [452, 343], [476, 352], [446, 366], [424, 388], [440, 410], [398, 438], [356, 468], [370, 498],
  [322, 528], [288, 556], [252, 598], [262, 646], [186, 716], [150, 790], [60, 900],
];
/** The slope's skyline: it comes down to the sea in a long, flattening line. */
const ridge = (x: number) => SEA - 96 * Math.pow(clamp((x - 392) / 1208), 1.22) - 4 * Math.sin(x * 0.011) * clamp((x - 600) / 300);
/** The shore as a smooth line through its points. */
function shore(g: Ctx, back = false) {
  const P = back ? [...SHORE].reverse() : SHORE;
  if (!back) g.moveTo(P[0][0], P[0][1]);
  else g.lineTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
  g.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
}

/** The land, the sea and the sky: everything that holds still. */
const still = () =>
  cached('vol-hawaii', () => {
    const [cv, g] = offscreen(1600, 900);
    sky(g, DUSK, SEA + 6);
    // a few early stars
    const r = prng(8);
    for (let i = 0; i < 70; i++) {
      const x = r() * 1600, y = r() * r() * 250, a = 0.15 + r() * 0.5;
      g.fillStyle = rgba('#dfe8ff', a * (1 - y / 280));
      g.fillRect(x, y, 1.6, 1.6);
    }
    // the sea
    const sg = g.createLinearGradient(0, SEA, 0, 900);
    sg.addColorStop(0, '#5d7aa3');
    sg.addColorStop(0.06, '#2c466f');
    sg.addColorStop(0.4, '#12233f');
    sg.addColorStop(1, '#070f20');
    g.fillStyle = sg;
    g.fillRect(0, SEA, 1600, 562);
    for (let i = 0; i < 150; i++) {
      const y = SEA + 3 + r() * r() * 330, x = r() * 620 - 40, w = (10 + r() * 50) * (0.3 + (y - SEA) / 260);
      g.fillStyle = rgba('#a9c0e2', 0.05 + 0.12 * r());
      g.fillRect(x, y, w, 1.3);
    }
    // the land: a long low slope, black
    g.beginPath();
    g.moveTo(SHORE[0][0], SHORE[0][1]);
    for (let x = 392; x <= 1600; x += 12) g.lineTo(x, ridge(x));
    g.lineTo(1600, 900);
    shore(g, true);
    g.closePath();
    const lg = g.createLinearGradient(0, 250, 0, 700);
    lg.addColorStop(0, '#0d1524');
    lg.addColorStop(1, '#05080f');
    g.fillStyle = lg;
    g.fill();
    g.save();
    g.clip();
    // old flows, one over another: the sky's last light on their backs
    for (let i = 0; i < 260; i++) {
      const y = 300 + r() * r() * 400, x = 300 + r() * 1300, k = 0.25 + (y - 290) / 300;
      g.beginPath();
      g.ellipse(x, y, (26 + r() * 70) * k, (2 + r() * 5) * k, -0.1 - r() * 0.12, Math.PI * 1.05, Math.PI * 1.95);
      g.strokeStyle = rgba('#7f9cc8', 0.05 + 0.1 * r());
      g.lineWidth = 1 + k;
      g.stroke();
    }
    g.restore();
    // surf along the shore
    g.beginPath();
    shore(g);
    g.strokeStyle = rgba('#cfe0f8', 0.1);
    g.lineWidth = 9;
    g.stroke();
    g.strokeStyle = rgba('#dfeafa', 0.3);
    g.lineWidth = 2;
    g.stroke();
    return cv;
  });

/** Hawaii, with the river running. `t` is the film's clock. */
export function hawaii(c: Ctx, t: number) {
  c.drawImage(still(), 0, 0);
  const end = river[river.length - 1];
  // the river's light on the land and in the sky above it
  c.save();
  for (let i = 0; i < river.length; i += 10) {
    const p = river[i];
    light(c, p.x, p.y, 40 + p.w * 7, C.ember, 0.2);
  }
  light(c, river[0].x, river[0].y - 4, 70, C.fire, 0.4);
  // and on the water where it goes in
  light(c, end.x - 60, end.y + 20, 260, C.ember, 0.34);
  for (let i = 0; i < 26; i++) {
    const y = end.y - 26 + i * 9, w = 150 - Math.abs(i - 8) * 6;
    c.fillStyle = rgba(C.fire, 0.1 + 0.08 * Math.sin(i * 2.1 + t * 1.4));
    c.fillRect(end.x - 40 - w + Math.sin(i * 1.7 + t * 0.9) * 8, y, w, 2);
  }
  // the river
  ribbon(c, 1.5);
  c.fillStyle = rgba('#7a1c04', 0.75);
  c.fill();
  ribbon(c, 1);
  c.fillStyle = C.ember;
  c.fill();
  ribbon(c, 0.7);
  c.fillStyle = C.fire;
  c.fill();
  ribbon(c, 0.36);
  c.fillStyle = C.hot;
  c.fill();
  // skin, cooling dark on its back, carried down
  const r = prng(19);
  const n = river.length - 1;
  for (let i = 0; i < 110; i++) {
    const ph = r(), side = (r() * 2 - 1) * 0.82, len = 0.5 + r(), sp = 0.05 + 0.02 * r();
    const u = (ph + t * sp) % 1;
    const p = river[Math.floor(u * u * 0.4 * n + u * 0.6 * n)];
    const edge = Math.abs(side);
    c.globalAlpha = (0.25 + 0.4 * edge) * Math.min(1, u * 10, (1 - u) * 14);
    c.fillStyle = edge > 0.5 ? '#5a1304' : '#e8641c';
    c.beginPath();
    c.ellipse(p.x + p.nx * p.w * side, p.y + p.ny * p.w * side * 0.62, p.w * 0.5 * len, p.w * 0.13, Math.atan2(-p.nx, p.ny) + Math.PI, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  // where it meets the sea: steam, lit from below
  const s = prng(23);
  for (let i = 0; i < 46; i++) {
    const ph = s(), sx = s() * 2 - 1, big = 0.7 + 0.6 * s(), sp = 0.07 + 0.04 * s();
    const u = (ph + t * sp) % 1;
    const x = end.x - 26 + sx * (26 + 60 * u) - 90 * u * u;
    const y = end.y + 6 - 330 * (u * 0.75 + 0.25 * u * u);
    putPuff(c, i, PLUME, x, y, (26 + 74 * u) * big, 0.62 * Math.min(1, u * 7) * (1 - u) * (1 - u * 0.3));
  }
  light(c, end.x - 20, end.y - 6, 120, C.fire, 0.46);
  light(c, end.x - 14, end.y, 44, C.hot, 0.5);
  c.restore();
}
