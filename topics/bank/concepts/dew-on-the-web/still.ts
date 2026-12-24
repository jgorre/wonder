/**
 * Concept 2, "Dew on the web": a promise is a thread of silk strung through the night air
 * between you and your bank, and money is the dew that gathers on it. Macro, cold and lunar:
 * one thread sharp, everything else soft light. The bank is where thousands of threads meet.
 *
 *   npx tsx scripts/draw.ts topics/bank/concepts/dew-on-the-web/still.ts hero topics/bank/concepts/dew-on-the-web/1.3-hero.png
 *   npx tsx scripts/draw.ts topics/bank/concepts/dew-on-the-web/still.ts signature topics/bank/concepts/dew-on-the-web/2.4-new-money.png
 */
import { TAU, clamp, lerp, prng, type Ctx } from '../../../../src/engine/draw';
import { H, SERIF, W, caption, glow, grain, soft, vignette } from '../kit';

const MOON = '206,226,255'; // silk and dew in moonlight
const ICE = '150,200,255';
const PEARL = '255,244,226'; // the warm heart of the light a drop has gathered
const VIOLET = '176,128,255'; // your promise: a thread that never carries dew
const SCRIM: [number, number, number] = [3, 5, 14];

type P = [number, number];
const quad = (a: P, b: P, d: P, t: number): P => [
  (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * b[0] + t * t * d[0],
  (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * b[1] + t * t * d[1],
];

/** The night: indigo falling to black, a wash of moonlit mist, and the far air. */
function night(c: Ctx, seed: number, lightX: number, lightY: number) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#04060f');
  g.addColorStop(0.45, '#080d24');
  g.addColorStop(1, '#03040b');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  glow(c, lightX, lightY, 900, '34,48,112', 0.5);
  glow(c, lightX, lightY, 420, '60,84,170', 0.26);
  const rand = prng(seed);
  for (let i = 0; i < 26; i++) {
    const x = rand() * W;
    const y = 120 + rand() * 640;
    glow(c, x, y, 180 + rand() * 360, i % 3 ? '40,56,130' : '70,60,150', 0.035 + rand() * 0.05, 0.35 + rand() * 0.3);
  }
}

/** A point of light well out of focus: a flat disc with a slightly brighter edge. */
function bokeh(c: Ctx, x: number, y: number, r: number, rgb: string, a: number) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a * 0.75})`);
  g.addColorStop(0.78, `rgba(${rgb},${a * 0.85})`);
  g.addColorStop(0.92, `rgba(${rgb},${a * 1.25})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.restore();
}

/**
 * The bank, far off and out of focus: the place where thousands of threads meet. Threads fan
 * out of the hub in every direction, each beaded with dew that the distance turns to discs.
 */
function hub(c: Ctx, hx: number, hy: number, seed: number, scale = 1) {
  const rand = prng(seed);
  soft(
    c,
    3,
    (g) => {
      g.lineCap = 'round';
      for (let i = 0; i < 230; i++) {
        const a = rand() * TAU;
        const len = (260 + rand() * 1300) * scale;
        const sag = (rand() - 0.2) * 70;
        const ex = hx + Math.cos(a) * len;
        const ey = hy + Math.sin(a) * len * 0.72;
        g.strokeStyle = `rgba(${MOON},${0.04 + rand() * 0.1})`;
        g.lineWidth = 0.6 + rand() * 1.1;
        g.beginPath();
        g.moveTo(hx, hy);
        g.quadraticCurveTo((hx + ex) / 2, (hy + ey) / 2 + sag, ex, ey);
        g.stroke();
      }
    },
    1,
    'lighter',
  );
  // the dew on them: dense and small near the hub, sparse and large towards us
  for (let i = 0; i < 520; i++) {
    const a = rand() * TAU;
    const d = Math.pow(rand(), 1.9);
    const len = (14 + d * 900) * scale;
    const x = hx + Math.cos(a) * len;
    const y = hy + Math.sin(a) * len * 0.72 + d * 30;
    const r = (2.2 + d * 15 * rand() + rand() * 3) * scale;
    bokeh(c, x, y, r, rand() < 0.2 ? ICE : MOON, (0.05 + rand() * 0.16) * (1 - d * 0.55));
  }
  glow(c, hx, hy, 300 * scale, '110,140,230', 0.3);
  glow(c, hx, hy, 120 * scale, MOON, 0.3);
  glow(c, hx, hy, 26 * scale, '255,255,255', 0.4);
}

interface Strand {
  /** the thread's line, t from the far end (0) to the near end (1) */
  at: (t: number) => P;
  /** depth at t: -1 far, 0 in focus, +1 against the lens */
  z: (t: number) => number;
  rgb: string;
  /** brightness */
  a: number;
  /** dew along the thread, 0 to 1 */
  dew: number;
  seed: number;
  /** a heavier thread (1 is silk) */
  wide?: number;
}

const BLURS = [0, 1.5, 3.5, 6, 9, 13, 18];
const blurOf = (z: number) => Math.pow(Math.abs(z), 1.25) * 18;
const bucket = (z: number) => {
  const b = blurOf(z);
  let k = 0;
  while (k < BLURS.length - 1 && b > (BLURS[k] + BLURS[k + 1]) / 2) k++;
  return k;
};

/** One thread with depth of field: sharp where z is 0, soft and wide towards either end. */
function strand(c: Ctx, s: Strand) {
  const N = 260;
  const rand = prng(s.seed);
  const beads: { t: number; r: number; k: number }[] = [];
  for (let t = rand() * 0.01; t < 1; t += 0.006 + rand() * 0.016) {
    if (rand() < s.dew) beads.push({ t, r: 1.2 + Math.pow(rand(), 2.2) * 3.6, k: rand() });
  }
  for (let k = BLURS.length - 1; k >= 0; k--) {
    const draw = (g: Ctx) => {
      g.lineCap = 'round';
      for (let i = 0; i < N; i++) {
        const t0 = i / N;
        const t1 = (i + 1.4) / N;
        const z = s.z((t0 + t1) / 2);
        if (bucket(z) !== k) continue;
        const [x0, y0] = s.at(t0);
        const [x1, y1] = s.at(Math.min(1, t1));
        const near = Math.max(0, z);
        g.strokeStyle = `rgba(${s.rgb},${s.a * (0.85 - Math.abs(z) * 0.35)})`;
        g.lineWidth = (1.7 + near * 7 + (z < 0 ? z * 0.9 : 0)) * (s.wide ?? 1);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      }
    };
    if (k === 0) draw(c);
    else soft(c, BLURS[k], draw, 1, 'lighter');
  }
  // the dew: pearls where the thread is sharp, discs of light where it is not
  for (const b of beads) {
    const z = s.z(b.t);
    const [x, y] = s.at(b.t);
    const blur = blurOf(z);
    if (blur < 1.2) {
      const r = b.r;
      c.save();
      const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y + r * 0.9, r * 1.5);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * s.a})`);
      g.addColorStop(0.45, `rgba(${MOON},${0.5 * s.a})`);
      g.addColorStop(1, `rgba(${ICE},0)`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y + r * 0.7, r, 0, TAU);
      c.fill();
      c.restore();
      if (b.r > 3) glow(c, x, y + r * 0.7, r * 5, MOON, 0.16 * s.a);
    } else {
      const r = b.r * 0.8 + blur * (0.55 + b.k * 0.5);
      bokeh(c, x, y + 2, r, b.k < 0.25 ? ICE : MOON, clamp((0.5 * s.a) / (1 + blur * 0.32)));
    }
  }
}

/** The outline of a hanging drop: round at the foot, drawn up a little where it holds the thread. */
function dropPath(c: Ctx, x: number, y: number, R: number, grow = 0) {
  c.beginPath();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * TAU;
    const up = Math.max(0, -Math.sin(a));
    const rx = (R + grow) * Math.cos(a) * (1 - 0.13 * Math.pow(up, 1.6));
    const ry = (R + grow) * Math.sin(a) * (Math.sin(a) < 0 ? 1 + 0.2 * Math.pow(up, 1.4) : 1.02);
    if (i) c.lineTo(x + rx, y + ry);
    else c.moveTo(x + rx, y + ry);
  }
  c.closePath();
}

/**
 * A drop of dew hanging on the thread, big in the lens. Like any drop it is a lens itself: the
 * light behind it (upper right) comes out as a bright crescent low on its far side, and the
 * number it stands for is the light inside. `lit` (0 to 1) is how strongly it shines: a quiet
 * drop is mostly night, a new one is full of light.
 */
function drop(c: Ctx, x: number, y: number, R: number, label: string, lit: number) {
  glow(c, x, y, R * (3 + lit * 3), '80,120,235', 0.16 + lit * 0.34);
  glow(c, x, y, R * (1.6 + lit * 0.5), MOON, 0.1 + lit * 0.42);
  c.save();
  dropPath(c, x, y, R);
  c.clip();
  // body: the night seen through water, a little lighter than the air around it
  const body = c.createLinearGradient(x + R * 0.5, y - R * 1.1, x - R * 0.4, y + R);
  body.addColorStop(0, lit > 0.5 ? '#16255f' : '#0a1232');
  body.addColorStop(0.45, lit > 0.5 ? '#2a47a8' : '#101c4c');
  body.addColorStop(1, lit > 0.5 ? '#7fa2ff' : '#2b4496');
  c.globalAlpha = 0.9;
  c.fillStyle = body;
  c.fillRect(x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6);
  c.globalAlpha = 1;
  // the crescent: the light it has gathered, thrown to the side away from the light
  c.save();
  c.translate(x - R * 0.2, y + R * 0.3);
  c.rotate(-0.62);
  glow(c, 0, R * 0.62, R * 1.15, MOON, 0.5 + lit * 0.4, 0.5);
  glow(c, 0, R * 0.7, R * 0.72, PEARL, 0.55 + lit * 0.45, 0.36);
  c.restore();
  // the light inside
  glow(c, x, y + R * 0.08, R * 1.05, lit > 0.5 ? '200,220,255' : '110,150,255', 0.16 + lit * 0.62);
  glow(c, x, y + R * 0.08, R * 0.6, PEARL, lit * 0.34);
  // the hub behind us, small and turned over in the crown of the drop
  glow(c, x - R * 0.36, y - R * 0.46, R * 0.36, '150,185,255', 0.34);
  // towards its edge a drop darkens, which is what makes it round
  const edge = c.createRadialGradient(x + R * 0.06, y - R * 0.04, R * 0.7, x, y, R * 1.12);
  edge.addColorStop(0, 'rgba(2,4,14,0)');
  edge.addColorStop(0.72, `rgba(2,4,14,${0.3 - lit * 0.12})`);
  edge.addColorStop(1, `rgba(2,4,14,${0.72 - lit * 0.3})`);
  c.fillStyle = edge;
  c.fillRect(x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6);
  c.restore();

  // rim light: a hair of white on the side of the light, and the faintest line round the rest
  c.save();
  c.globalCompositeOperation = 'lighter';
  dropPath(c, x, y, R, -0.8);
  const rim = c.createLinearGradient(x + R, y - R * 1.1, x - R * 0.9, y + R);
  rim.addColorStop(0, 'rgba(255,255,255,0.95)');
  rim.addColorStop(0.3, `rgba(${MOON},0.5)`);
  rim.addColorStop(0.55, `rgba(${MOON},0.1)`);
  rim.addColorStop(0.85, `rgba(${MOON},${0.34 + lit * 0.3})`);
  rim.addColorStop(1, `rgba(255,255,255,${0.6 + lit * 0.3})`);
  c.strokeStyle = rim;
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();

  // the window of the sky: one hard highlight and its small twin
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.translate(x + R * 0.4, y - R * 0.56);
  c.rotate(0.74);
  c.scale(1, 0.42);
  const hl = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.19);
  hl.addColorStop(0, 'rgba(255,255,255,1)');
  hl.addColorStop(0.55, 'rgba(235,243,255,0.75)');
  hl.addColorStop(1, 'rgba(200,220,255,0)');
  c.fillStyle = hl;
  c.beginPath();
  c.arc(0, 0, R * 0.19, 0, TAU);
  c.fill();
  c.restore();
  glow(c, x + R * 0.4, y - R * 0.56, R * 0.46, '255,255,255', 0.22);
  glow(c, x + R * 0.62, y - R * 0.2, R * 0.05, '255,255,255', 0.8);

  // the number
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `380 ${R * 0.5}px ${SERIF}`;
  c.shadowColor = lit > 0.5 ? 'rgba(20,40,120,0.9)' : 'rgba(140,185,255,0.8)';
  c.shadowBlur = R * 0.2;
  c.fillStyle = '#f6faff';
  c.fillText(label, x, y + R * 0.1);
  if (lit > 0.5) {
    c.shadowColor = 'rgba(255,255,255,0.9)';
    c.shadowBlur = R * 0.3;
    c.fillText(label, x, y + R * 0.1);
  }
  c.restore();
}

/** The picture of cash in a vault that the viewer arrived with, going back to mist. */
function vaultGhost(c: Ctx, x: number, y: number, R: number, seed: number) {
  const rand = prng(seed);
  soft(
    c,
    5,
    (g) => {
      g.strokeStyle = `rgba(${MOON},0.2)`;
      g.lineWidth = R * 0.1;
      g.beginPath();
      g.arc(x, y, R, 0, TAU);
      g.stroke();
      g.lineWidth = R * 0.025;
      g.strokeStyle = `rgba(${MOON},0.16)`;
      g.beginPath();
      g.arc(x, y, R * 0.8, 0, TAU);
      g.stroke();
      // the wheel
      g.lineWidth = R * 0.04;
      g.beginPath();
      g.arc(x, y, R * 0.3, 0, TAU);
      g.stroke();
      for (let i = 0; i < 5; i++) {
        const a = -0.4 + (i * TAU) / 5;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * R * 0.08, y + Math.sin(a) * R * 0.08);
        g.lineTo(x + Math.cos(a) * R * 0.42, y + Math.sin(a) * R * 0.42);
        g.stroke();
      }
      // bolts
      g.fillStyle = `rgba(${MOON},0.2)`;
      for (let i = 0; i < 16; i++) {
        const a = (i * TAU) / 16;
        g.beginPath();
        g.arc(x + Math.cos(a) * R * 0.9, y + Math.sin(a) * R * 0.9, R * 0.022, 0, TAU);
        g.fill();
      }
      // it is coming apart on the side nearest the thread: eaten away in soft bites
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 70; i++) {
        const a = -1.1 + rand() * 2.2;
        const d = R * (0.2 + rand() * 0.95);
        const r = R * (0.06 + rand() * 0.2);
        const gx = x + Math.cos(a) * d;
        const gy = y + Math.sin(a) * d;
        const e = g.createRadialGradient(gx, gy, 0, gx, gy, r);
        e.addColorStop(0, 'rgba(0,0,0,0.9)');
        e.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = e;
        g.fillRect(gx - r, gy - r, r * 2, r * 2);
      }
    },
    1,
    'lighter',
  );
  // what it is turning into: drifting mist, lifting away up and to the right
  for (let i = 0; i < 150; i++) {
    const a = -1.25 + rand() * 2.3;
    const d = R * (0.5 + rand() * 0.9) + Math.pow(rand(), 2) * R * 0.9;
    const px = x + Math.cos(a) * d + rand() * 40;
    const py = y + Math.sin(a) * d - Math.pow(rand(), 2) * 120;
    bokeh(c, px, py, 1.5 + rand() * 5, MOON, 0.04 + rand() * 0.09);
  }
}

/** Threads of other people's promises, at their own depths, crossing the dark. */
function others(c: Ctx, seed: number, hx: number, hy: number, n: number) {
  const rand = prng(seed);
  for (let i = 0; i < n; i++) {
    const z = i < n * 0.7 ? -(0.35 + rand() * 0.5) : 0.55 + rand() * 0.4;
    const a = 1.9 + rand() * 2.3;
    const len = 900 + rand() * 900;
    const end: P = [hx + Math.cos(a) * len, hy + Math.sin(a) * len * 0.8 + 80];
    const mid: P = [(hx + end[0]) / 2, (hy + end[1]) / 2 + 30 + rand() * 90];
    strand(c, {
      at: (t) => quad([hx, hy], mid, end, t),
      z: (t) => lerp(-1, z, Math.min(1, t * 1.6)),
      rgb: MOON,
      a: 0.5 + rand() * 0.3,
      dew: 0.35 + rand() * 0.4,
      seed: seed * 31 + i,
    });
  }
}

/** 1.2 to 1.3: no vault, no pile of cash. A thread from your bank to you, and a drop on it. */
export function hero(c: Ctx) {
  const HX = 1180;
  const HY = 232;
  const D: P = [742, 452];
  const R = 104;
  night(c, 11, HX, HY);
  vaultGhost(c, 300, 372, 232, 5);
  hub(c, HX, HY, 3);
  others(c, 21, HX, HY, 9);

  // your thread: from the hub down to the drop that weighs on it, then up and out past the lens
  const top: P = [D[0], D[1] - R * 1.02];
  const far = (t: number) => quad([HX, HY], [lerp(HX, top[0], 0.55), lerp(HY, top[1], 0.55) + 46], top, t);
  const nearEnd: P = [-80, 250];
  const near = (t: number) => quad(top, [lerp(top[0], nearEnd[0], 0.45), lerp(top[1], nearEnd[1], 0.45) + 58], nearEnd, t);
  strand(c, { at: far, z: (t) => -Math.pow(1 - t, 1.5) * 0.95, rgb: MOON, a: 1, dew: 0.8, seed: 77 });
  strand(c, { at: near, z: (t) => Math.pow(t, 1.3) * 0.95, rgb: MOON, a: 1, dew: 0.8, seed: 78 });
  drop(c, D[0], D[1], R, '2,000', 0.35);

  // the very near: dew on threads against the lens
  const rand = prng(40);
  for (let i = 0; i < 9; i++) {
    const x = i < 5 ? rand() * 420 : 1150 + rand() * 450;
    const y = i < 5 ? 470 + rand() * 330 : 520 + rand() * 300;
    bokeh(c, x, y, 34 + rand() * 60, i % 2 ? ICE : MOON, 0.035 + rand() * 0.04);
  }
  vignette(c, '2,3,10', 0.78, 760, 430);
  caption(c, ['What you have is a promise.'], SCRIM, '#eef4ff');
  grain(c, 0.045, 3);
}

/** 2.4: two threads were spun; on one of them, out of nothing but the air, the dew gathers. */
export function signature(c: Ctx) {
  const HX = 1330;
  const HY = 170;
  const D: P = [690, 392];
  const R = 128;
  night(c, 12, HX, HY);
  hub(c, HX, HY, 8, 0.85);
  others(c, 52, HX, HY, 6);
  const rand = prng(90);

  // the new drop's light in the air around it: broad soft beams, nothing sharp
  soft(
    c,
    9,
    (g) => {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const a = rand() * TAU;
        const len = R * (2 + rand() * 2.8);
        const lg = g.createLinearGradient(D[0], D[1], D[0] + Math.cos(a) * len, D[1] + Math.sin(a) * len);
        lg.addColorStop(0, `rgba(${MOON},0)`);
        lg.addColorStop(0.3, `rgba(${MOON},${0.1 + rand() * 0.14})`);
        lg.addColorStop(1, `rgba(${MOON},0)`);
        g.strokeStyle = lg;
        g.lineWidth = 6 + rand() * 22;
        g.beginPath();
        g.moveTo(D[0], D[1]);
        g.lineTo(D[0] + Math.cos(a) * len, D[1] + Math.sin(a) * len);
        g.stroke();
      }
    },
    1,
    'lighter',
  );

  // your promise to the bank: the same span, the other way. It stays a bare thread.
  const yA: P = [HX + 10, HY + 18];
  const yB: P = [-80, 640];
  const yM: P = [D[0] + 40, D[1] + R * 1.95];
  const yC: P = [2 * yM[0] - (yA[0] + yB[0]) / 2, 2 * yM[1] - (yA[1] + yB[1]) / 2];
  const yours = (t: number) => quad(yA, yC, yB, t);
  const zY = (t: number) => Math.sign(t - 0.5) * Math.pow(Math.abs(t - 0.5) * 2, 1.4) * 0.95;
  strand(c, { at: yours, z: zY, rgb: VIOLET, a: 1, dew: 0, seed: 5, wide: 1.7 });
  glow(c, yM[0], yM[1], 150, '150,110,255', 0.16, 0.4);

  // the air giving up its water: mist drawn in from every side, thickening as it nears
  soft(
    c,
    2,
    (g) => {
      g.lineCap = 'round';
      for (let i = 0; i < 420; i++) {
        const a = rand() * TAU;
        const u = Math.pow(rand(), 0.8);
        const d = R * (1.1 + u * 3.4);
        const len = 14 + (1 - u) * 60 * rand();
        const swirl = 0.5;
        const x = D[0] + Math.cos(a) * d;
        const y = D[1] + Math.sin(a) * d * 0.94;
        const dx = -Math.cos(a) + Math.sin(a) * swirl;
        const dy = -Math.sin(a) - Math.cos(a) * swirl;
        const lg = g.createLinearGradient(x, y, x + dx * len, y + dy * len);
        const al = (0.08 + rand() * 0.4) * Math.pow(1 - u, 1.2);
        lg.addColorStop(0, `rgba(${MOON},0)`);
        lg.addColorStop(1, `rgba(${MOON},${al})`);
        g.strokeStyle = lg;
        g.lineWidth = 1.5 + rand() * 3.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + dx * len, y + dy * len);
        g.stroke();
      }
    },
    1,
    'lighter',
  );
  // and the droplets it is made of, larger and brighter the closer they have come
  for (let i = 0; i < 300; i++) {
    const a = rand() * TAU;
    const u = Math.pow(rand(), 1.15);
    const d = R * (1.1 + u * 3.9);
    const x = D[0] + Math.cos(a) * d;
    const y = D[1] + Math.sin(a) * d * 0.92;
    const r = 0.8 + (1 - u) * 3.6 * rand() + rand() * 1.2;
    glow(c, x, y, r * 2.6, rand() < 0.25 ? ICE : MOON, (0.25 + rand() * 0.5) * (1 - u * 0.8));
    if (r > 2.4) glow(c, x - r * 0.3, y - r * 0.3, r * 0.9, '255,255,255', 0.7 * (1 - u));
  }

  // the bank's promise to you: the thread the dew is gathering on
  const top: P = [D[0], D[1] - R * 1.02];
  const far = (t: number) => quad([HX, HY], [lerp(HX, top[0], 0.55), lerp(HY, top[1], 0.55) + 40], top, t);
  const nearEnd: P = [-80, 150];
  const near = (t: number) => quad(top, [lerp(top[0], nearEnd[0], 0.45), lerp(top[1], nearEnd[1], 0.45) + 60], nearEnd, t);
  strand(c, { at: far, z: (t) => -Math.pow(1 - t, 1.5) * 0.95, rgb: '235,243,255', a: 1, dew: 0.85, seed: 61 });
  strand(c, { at: near, z: (t) => Math.pow(t, 1.3) * 0.95, rgb: '235,243,255', a: 1, dew: 0.85, seed: 62 });
  drop(c, D[0], D[1], R, '10,000', 1);

  for (let i = 0; i < 7; i++) {
    const x = i < 3 ? rand() * 300 : 1200 + rand() * 400;
    const y = 540 + rand() * 280;
    bokeh(c, x, y, 34 + rand() * 60, i % 2 ? ICE : MOON, 0.03 + rand() * 0.04);
  }
  vignette(c, '2,3,10', 0.78, 740, 400);
  caption(c, ['So 10,000 dollars of new money now exists.'], SCRIM, '#eef4ff');
  grain(c, 0.045, 4);
}
