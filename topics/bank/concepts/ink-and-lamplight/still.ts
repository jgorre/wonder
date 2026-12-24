/**
 * Concept 1, "Ink and lamplight": a promise is a thing you can hold, a signed slip of paper on
 * a desk at night, under one lamp. Close, warm and quiet. Ordinary ink is a promise; ink that
 * has become money glows gold and lights the paper it is written on.
 *
 *   npx tsx scripts/draw.ts topics/bank/concepts/ink-and-lamplight/still.ts hero topics/bank/concepts/ink-and-lamplight/1.3-hero.png
 *   npx tsx scripts/draw.ts topics/bank/concepts/ink-and-lamplight/still.ts signature topics/bank/concepts/ink-and-lamplight/2.4-new-money.png
 */
import { TAU, clamp, lerp, offscreen, prng, type Ctx } from '../../../../src/engine/draw';
import { H, SERIF, W, caption, glow, grain, soft, vignette } from '../kit';

const GOLD = '255,196,96';
const EMBER = '255,150,50';
const SCRIM: [number, number, number] = [10, 6, 3];

// ---------------------------------------------------------------- the camera over the desk

type V3 = [number, number, number];
const EYE: V3 = [0, 7.5, -11]; // above the near edge of the desk, looking down and across it
const F = 1750;
/** A point in the room (x right, y up from the desk top, z away from us) to the picture. */
function P(p: V3): [number, number] {
  const dx = p[0] - EYE[0];
  const dy = p[1] - EYE[1];
  const dz = p[2] - EYE[2];
  const yc = dy * 0.838 + dz * 0.546;
  const zc = -dy * 0.546 + dz * 0.838;
  return [W / 2 + (F * dx) / zc, H / 2 - (F * yc) / zc];
}
/** How many pixels one unit is at that point. */
const scaleAt = (p: V3) => F / (-(p[1] - EYE[1]) * 0.546 + (p[2] - EYE[2]) * 0.838);

/** Draw a picture onto any surface in the room: a grid of small triangles, each mapped flat. */
function drape(c: Ctx, img: HTMLCanvasElement, at: (u: number, v: number) => [number, number], nu = 20, nv = 10) {
  const tw = img.width;
  const th = img.height;
  const tri = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, u0: number, v0: number, u1: number, v1: number, u2: number, v2: number) => {
    const mx = (x0 + x1 + x2) / 3;
    const my = (y0 + y1 + y2) / 3;
    const grow = (x: number, y: number): [number, number] => {
      const d = Math.hypot(x - mx, y - my) || 1;
      return [x + ((x - mx) / d) * 0.8, y + ((y - my) / d) * 0.8];
    };
    c.save();
    c.beginPath();
    c.moveTo(...grow(x0, y0));
    c.lineTo(...grow(x1, y1));
    c.lineTo(...grow(x2, y2));
    c.closePath();
    c.clip();
    const den = u0 * (v2 - v1) - u1 * v2 + u2 * v1 + (u1 - u2) * v0;
    const a = -(v0 * (x2 - x1) - v1 * x2 + v2 * x1 + (v1 - v2) * x0) / den;
    const b = (v1 * y2 + v0 * (y1 - y2) - v2 * y1 + (v2 - v1) * y0) / den;
    const cc = (u0 * (x2 - x1) - u1 * x2 + u2 * x1 + (u1 - u2) * x0) / den;
    const d = -(u1 * y2 + u0 * (y1 - y2) - u2 * y1 + (u2 - u1) * y0) / den;
    const e = (u0 * (v2 * x1 - v1 * x2) + v0 * (u1 * x2 - u2 * x1) + (u2 * v1 - u1 * v2) * x0) / den;
    const f = (u0 * (v2 * y1 - v1 * y2) + v0 * (u1 * y2 - u2 * y1) + (u2 * v1 - u1 * v2) * y0) / den;
    c.transform(a, b, cc, d, e, f);
    c.drawImage(img, 0, 0);
    c.restore();
  };
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const [ua, ub, va, vb] = [i / nu, (i + 1) / nu, j / nv, (j + 1) / nv];
      const p00 = at(ua, va);
      const p10 = at(ub, va);
      const p11 = at(ub, vb);
      const p01 = at(ua, vb);
      tri(p00[0], p00[1], p10[0], p10[1], p11[0], p11[1], ua * tw, va * th, ub * tw, va * th, ub * tw, vb * th);
      tri(p00[0], p00[1], p11[0], p11[1], p01[0], p01[1], ua * tw, va * th, ub * tw, vb * th, ua * tw, vb * th);
    }
}

// ---------------------------------------------------------------- a slip of paper

const TW = 1100;
const TH = 480;

interface Slip {
  x: number;
  z: number;
  rot: number;
  w: number;
  d: number;
  /** how far its near right corner lifts off the desk */
  curl: number;
  paper: HTMLCanvasElement;
  ink: HTMLCanvasElement;
}

const slipAt = (s: Slip, u: number, v: number): V3 => {
  const lx = (u - 0.5) * s.w;
  const lz = (0.5 - v) * s.d;
  const lift = 0.012 + s.curl * Math.pow(Math.max(0, u - 0.4) / 0.6, 2.2) * Math.pow(v, 1.6) + s.curl * 0.25 * Math.pow(Math.max(0, 0.3 - u) / 0.3, 2) * Math.pow(1 - v, 2);
  return [s.x + lx * Math.cos(s.rot) - lz * Math.sin(s.rot), lift, s.z + lx * Math.sin(s.rot) + lz * Math.cos(s.rot)];
};

/** The torn edge two slips share: they were one sheet, and one loan. */
function tear(seed: number): number[] {
  const rand = prng(seed);
  const out: number[] = [];
  let y = 0;
  for (let i = 0; i <= 110; i++) {
    y = clamp(y + (rand() - 0.5) * 9, -7, 7);
    out.push(y + (rand() - 0.5) * 3);
  }
  return out;
}

/**
 * The paper and what is written on it. `tone` is the ink: 'money' is gold that gives light,
 * 'plain' is ordinary dark ink. `torn` cuts a deckled edge along the top or the bottom.
 * Returns the sheet, and the number alone (for the light it gives).
 */
function writeSlip(number: string, tone: 'money' | 'plain', seed: number, torn?: 'top' | 'bottom'): [HTMLCanvasElement, HTMLCanvasElement] {
  const rand = prng(seed);
  const [paper, g] = offscreen(TW, TH);
  const base = g.createLinearGradient(0, 0, TW, TH);
  base.addColorStop(0, '#d9c59c');
  base.addColorStop(0.5, '#e0cea8');
  base.addColorStop(1, '#cdb78c');
  g.fillStyle = base;
  g.fillRect(0, 0, TW, TH);
  // fibres and the faint mottle of rag paper
  for (let i = 0; i < 2600; i++) {
    const x = rand() * TW;
    const y = rand() * TH;
    const a = rand() * TAU;
    const len = 4 + rand() * 16;
    g.strokeStyle = rand() < 0.5 ? `rgba(120,90,50,${0.03 + rand() * 0.05})` : `rgba(255,250,235,${0.05 + rand() * 0.08})`;
    g.lineWidth = 0.6 + rand() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }
  for (let i = 0; i < 40; i++) {
    const x = rand() * TW;
    const y = rand() * TH;
    const r = 40 + rand() * 140;
    const m = g.createRadialGradient(x, y, 0, x, y, r);
    m.addColorStop(0, `rgba(150,110,60,${0.02 + rand() * 0.035})`);
    m.addColorStop(1, 'rgba(150,110,60,0)');
    g.fillStyle = m;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // an engraved border: two fine rules and a woven line between them
  const sepia = 'rgba(96,62,30,';
  g.strokeStyle = sepia + '0.5)';
  g.lineWidth = 1.6;
  g.strokeRect(34, 34, TW - 68, TH - 68);
  g.lineWidth = 1;
  g.strokeRect(56, 56, TW - 112, TH - 112);
  g.strokeStyle = sepia + '0.36)';
  g.lineWidth = 1;
  for (const ph of [0, Math.PI]) {
    g.beginPath();
    for (let x = 34; x <= TW - 34; x += 2) {
      const y = 45 + Math.sin(x * 0.11 + ph) * 7;
      if (x === 34) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.beginPath();
    for (let x = 34; x <= TW - 34; x += 2) {
      const y = TH - 45 + Math.sin(x * 0.11 + ph) * 7;
      if (x === 34) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.beginPath();
    for (let y = 34; y <= TH - 34; y += 2) {
      const x = 45 + Math.sin(y * 0.11 + ph) * 7;
      if (y === 34) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.beginPath();
    for (let y = 34; y <= TH - 34; y += 2) {
      const x = TW - 45 + Math.sin(y * 0.11 + ph) * 7;
      if (y === 34) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }

  // the number
  const [ink, k] = offscreen(TW, TH);
  const font = `500 216px ${SERIF}`;
  for (const t of [g, k]) {
    t.font = font;
    t.textAlign = 'center';
    t.textBaseline = 'alphabetic';
  }
  const nx = TW * 0.5;
  const ny = TH * 0.6;
  if (tone === 'money') {
    const gold = g.createLinearGradient(0, ny - 150, 0, ny);
    gold.addColorStop(0, '#fff6dc');
    gold.addColorStop(0.55, '#ffe2a0');
    gold.addColorStop(1, '#ffc766');
    g.fillStyle = gold;
    g.shadowColor = 'rgba(120,52,6,0.9)';
    g.shadowBlur = 9;
    g.fillText(number, nx, ny);
    g.fillText(number, nx, ny);
    g.shadowBlur = 0;
    k.fillStyle = '#fff';
    k.fillText(number, nx, ny);
  } else {
    g.fillStyle = '#2a1a12';
    g.fillText(number, nx, ny);
  }

  // signed: a rule, and a hand's quick flourish over it
  g.strokeStyle = sepia + '0.55)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(TW * 0.56, TH * 0.83);
  g.lineTo(TW * 0.9, TH * 0.83);
  g.stroke();
  g.strokeStyle = tone === 'money' ? '#3a2416' : '#241610';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = 3;
  // two different hands: the bank signs your slip, you sign the bank's
  const kx = tone === 'money' ? 1 : 0.86;
  const ky = tone === 'money' ? 1 : 1.25;
  const ox = TW * 0.6;
  const oy = TH * 0.815;
  const q = (x: number, y: number): [number, number] => [ox + x * kx, oy + y * ky];
  const hand: number[][] = [
    [10, -70, 40, -80, 34, -20],
    [30, 10, 10, 14, 22, -14],
    [34, -40, 56, -30, 52, -6],
    [50, 6, 70, -34, 78, -10],
    [84, 6, 96, -26, 106, -8],
    [112, 2, 128, -20, 140, -6],
    [160, 10, 190, -60, 178, -66],
    [164, -70, 176, 10, 214, -4],
    [250, -18, 290, -16, 318, -10],
  ];
  g.beginPath();
  g.moveTo(...q(0, 0));
  for (const h of hand) g.bezierCurveTo(...q(h[0], h[1]), ...q(h[2], h[3]), ...q(h[4], h[5]));
  g.stroke();
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(...q(-14, 22));
  g.bezierCurveTo(...q(80, 36), ...q(220, 10), ...q(330, 16));
  g.stroke();

  // the paper darkens a touch towards its edges
  const edge = g.createRadialGradient(TW / 2, TH / 2, TH * 0.3, TW / 2, TH / 2, TW * 0.62);
  edge.addColorStop(0, 'rgba(120,84,40,0)');
  edge.addColorStop(1, 'rgba(120,84,40,0.2)');
  g.fillStyle = edge;
  g.fillRect(0, 0, TW, TH);

  if (torn) {
    const t = tear(41);
    for (const cv of [g, k]) {
      cv.globalCompositeOperation = 'destination-out';
      cv.fillStyle = '#000';
      cv.beginPath();
      if (torn === 'top') {
        cv.moveTo(0, 0);
        t.forEach((y, i) => cv.lineTo((i / 110) * TW, 12 + y));
        cv.lineTo(TW, 0);
      } else {
        cv.moveTo(0, TH);
        t.forEach((y, i) => cv.lineTo((i / 110) * TW, TH - 12 + y));
        cv.lineTo(TW, TH);
      }
      cv.closePath();
      cv.fill();
      cv.globalCompositeOperation = 'source-over';
    }
  }
  return [paper, ink];
}

// ---------------------------------------------------------------- the desk and the light

/** The desk top with no light on it yet: dark walnut, its grain running across the picture. */
function desk(c: Ctx, seed: number) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#4a2e1b');
  g.addColorStop(1, '#5c3a22');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const rand = prng(seed);
  c.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const z = -4.6 + Math.pow(rand(), 1.4) * 17;
    const x = (rand() - 0.5) * 30;
    const len = 0.8 + rand() * 7;
    const wob = (rand() - 0.5) * 0.12;
    const [x0, y0] = P([x, 0, z]);
    const [x1, y1] = P([x + len, 0, z + wob]);
    const dark = rand() < 0.62;
    c.strokeStyle = dark ? `rgba(26,13,6,${0.12 + rand() * 0.3})` : `rgba(150,100,56,${0.06 + rand() * 0.14})`;
    c.lineWidth = (0.006 + rand() * 0.02) * scaleAt([x, 0, z]);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }
}

interface Lamp {
  /** where on the desk its pool of light is centred */
  x: number;
  z: number;
  /** the pool's radius */
  r: number;
  power: number;
}

/** The light on everything: almost none, a pool from the lamp, and whatever the ink gives. */
function lightMap(lamp: Lamp, extra: { p: V3; r: number; rgb: string; a: number }[]): HTMLCanvasElement {
  const [cv, g] = offscreen(W, H);
  g.fillStyle = 'rgb(20,13,9)';
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  const pool = (p: V3, r: number, rgb: string, a: number) => {
    const [x, y] = P(p);
    const s = scaleAt(p);
    g.save();
    g.translate(x, y);
    g.scale(1, 0.56);
    const rad = g.createRadialGradient(0, 0, 0, 0, 0, r * s);
    rad.addColorStop(0, `rgba(${rgb},${a})`);
    rad.addColorStop(0.3, `rgba(${rgb},${a * 0.72})`);
    rad.addColorStop(0.62, `rgba(${rgb},${a * 0.24})`);
    rad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = rad;
    g.fillRect(-r * s, -r * s, r * s * 2, r * s * 2);
    g.restore();
  };
  pool([lamp.x, 0, lamp.z], lamp.r, '255,214,160', lamp.power);
  pool([lamp.x - 0.6, 0, lamp.z + 0.3], lamp.r * 0.45, '255,236,200', lamp.power * 0.3);
  for (const e of extra) pool(e.p, e.r, e.rgb, e.a);
  return cv;
}

/** The shadow a slip throws: tight where it lies flat, loose and soft where it has lifted. */
function slipShadow(c: Ctx, s: Slip, lamp: Lamp) {
  const rim: [number, number][] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) rim.push([i / N, 0]);
  for (let i = 1; i <= N; i++) rim.push([1, i / N]);
  for (let i = 1; i <= N; i++) rim.push([1 - i / N, 1]);
  for (let i = 1; i < N; i++) rim.push([0, 1 - i / N]);
  const cast = (k: number, grow: number) => (g: Ctx) => {
    g.fillStyle = '#000';
    g.beginPath();
    rim.forEach(([u, v], i) => {
      const p = slipAt(s, u, v);
      const away: V3 = [p[0] + (p[0] - lamp.x + 1.5) * p[1] * k + grow * (u - 0.5), 0, p[2] + (p[2] - lamp.z - 2.5) * p[1] * k - grow * (v - 0.5) - grow * 0.5];
      const [x, y] = P(away);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.closePath();
    g.fill();
  };
  soft(c, 9, cast(1.5, 0.1), 0.55);
  soft(c, 2.2, cast(0.6, 0.035), 0.7);
}

/** A slip, lying on the desk. */
function laySlip(c: Ctx, s: Slip) {
  drape(c, s.paper, (u, v) => P(slipAt(s, u, v)));
}

/** The light the gold ink gives off, laid over the finished picture. */
function inkLight(c: Ctx, s: Slip, strength: number) {
  const lay = (g: Ctx) => drape(g, s.ink, (u, v) => P(slipAt(s, u, v)));
  const [cv, k] = offscreen(W, H);
  lay(k);
  // tint the white number into light
  k.globalCompositeOperation = 'source-in';
  k.fillStyle = `rgb(${GOLD})`;
  k.fillRect(0, 0, W, H);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [blur, a] of [[52, 0.5], [20, 0.42], [5, 0.3], [0.6, 0.5]]) {
    c.filter = `blur(${blur}px)`;
    c.globalAlpha = Math.min(1, a * strength);
    c.drawImage(cv, 0, 0);
  }
  c.restore();
}

/** Dust hanging in the lamplight. */
function lampAir(c: Ctx, lamp: Lamp, seed: number) {
  const [lx, ly] = P([lamp.x, 0, lamp.z]);
  const rand = prng(seed);
  for (let i = 0; i < 120; i++) {
    const t = Math.pow(rand(), 0.7);
    const x = lerp(200, lx, t) + (rand() - 0.5) * (140 + t * 760);
    const y = lerp(-20, ly, t) + (rand() - 0.5) * (80 + t * 300) - 60;
    const r = 0.7 + Math.pow(rand(), 4) * 7;
    glow(c, x, y, r * 2.2, '255,214,160', (0.1 + rand() * 0.3) / (1 + r * 0.45));
  }
}

// ---------------------------------------------------------------- the cash that was never there

/** A box standing on the desk, as three faces. */
function box(c: Ctx, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, top: string, front: string, side: string) {
  const face = (pts: V3[], fill: string) => {
    c.fillStyle = fill;
    c.beginPath();
    pts.forEach((p, i) => {
      const [x, y] = P(p);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.closePath();
    c.fill();
  };
  const sx = (x0 + x1) / 2 < 0 ? x1 : x0;
  face([[sx, y0, z0], [sx, y0, z1], [sx, y1, z1], [sx, y1, z0]], side);
  face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], front);
  face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], top);
}

/**
 * The pile of cash the viewer expected, at the back of the desk where the light gives out:
 * bundles of notes, already thin as smoke, coming apart into dust that lifts into the lamp.
 */
function cashGhost(c: Ctx, seed: number) {
  const rand = prng(seed);
  const stacks: [number, number, number][] = [
    [-4.5, 5.75, 6],
    [-1.6, 5.75, 4],
    [1.3, 5.75, 5],
    [-3.1, 4.3, 3],
    [-0.2, 4.3, 5],
    [2.7, 4.3, 2],
  ];
  soft(
    c,
    3,
    (g) => {
      for (const [x, z, n] of stacks) {
        for (let i = 0; i < n; i++) {
          const jx = (rand() - 0.5) * 0.12;
          const jz = (rand() - 0.5) * 0.1;
          const y = i * 0.27;
          box(g, x + jx, x + jx + 2.6, y, y + 0.25, z + jz, z + jz + 1.15, '#c9c2a2', '#8f8a70', '#6c6852');
          // the paper band round each bundle
          box(g, x + jx + 1.0, x + jx + 1.6, y, y + 0.255, z + jz - 0.005, z + jz + 1.15, '#e9dfc0', '#c2b894', '#6c6852');
        }
      }
      // going: eaten away from the right and from above
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 260; i++) {
        const u = Math.pow(rand(), 0.6);
        const wx = lerp(-3.6, 5.6, u);
        const wy = rand() * 1.9 * (0.3 + u);
        const wz = 4.2 + rand() * 2.8;
        const [x, y] = P([wx, wy + (1 - u) * 1.6 * rand(), wz]);
        const r = 12 + rand() * 46 * (0.4 + u);
        const e = g.createRadialGradient(x, y, 0, x, y, r);
        e.addColorStop(0, `rgba(0,0,0,${0.5 + u * 0.5})`);
        e.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = e;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
    0.85,
  );
}

/** What the cash is turning into: dust, drifting up and across into the lamplight. */
function cashDust(c: Ctx, seed: number) {
  const rand = prng(seed);
  for (let i = 0; i < 520; i++) {
    const u = Math.pow(rand(), 0.75);
    const wx = lerp(-3.4, 6, u) + (rand() - 0.5) * 2;
    const wy = rand() * 1.8 + Math.pow(rand(), 2) * 2.6 * u;
    const wz = 4.2 + rand() * 3;
    const [x, y] = P([wx, wy, wz]);
    const r = 0.6 + Math.pow(rand(), 3) * 3.4;
    glow(c, x + u * 60 * rand(), y, r * 2.4, rand() < 0.3 ? GOLD : '226,206,170', (0.08 + rand() * 0.3) * (0.45 + u * 0.55));
  }
}

// ---------------------------------------------------------------- the two stills

/** 1.2 to 1.3: the pile of cash goes to dust; what lies under the lamp is a signed number. */
export function hero(c: Ctx) {
  const lamp: Lamp = { x: 0.1, z: 1.1, r: 5.8, power: 0.7 };
  const [paper, ink] = writeSlip('2,000', 'money', 3);
  const slip: Slip = { x: 0.15, z: 0.25, rot: -0.1, w: 5.3, d: 2.3, curl: 0.34, paper, ink };

  desk(c, 4);
  cashGhost(c, 12);
  slipShadow(c, slip, lamp);
  laySlip(c, slip);
  // light
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.drawImage(
    lightMap(lamp, [
      { p: [slip.x, 0, slip.z], r: 3.2, rgb: GOLD, a: 0.4 },
      { p: [-0.8, 0, 5.4], r: 6.5, rgb: '214,176,130', a: 0.55 },
    ]),
    0,
    0,
  );
  c.restore();
  // the lamp's shine on the polished wood
  const [sx, sy] = P([-2.6, 0, 3.4]);
  glow(c, sx, sy, 520, '255,190,120', 0.07, 0.3);
  cashDust(c, 13);
  inkLight(c, slip, 0.8);
  lampAir(c, lamp, 6);

  vignette(c, '6,3,1', 0.86, 800, 440);
  caption(c, ['What you have is a promise.'], SCRIM, '#fff1dc');
  grain(c, 0.05, 2);
}

/** 2.4: one sheet, torn in two. On your half the ink turns to gold; the bank's half stays ink. */
export function signature(c: Ctx) {
  const lamp: Lamp = { x: 0.9, z: 2.2, r: 5.4, power: 0.6 };
  const [paperA, inkA] = writeSlip('10,000', 'money', 3, 'top');
  const [paperB, inkB] = writeSlip('10,000', 'plain', 8, 'bottom');
  const mine: Slip = { x: -0.5, z: -0.35, rot: 0.05, w: 5.7, d: 2.45, curl: 0.3, paper: paperA, ink: inkA };
  const theirs: Slip = { x: 2.3, z: 3.9, rot: -0.2, w: 5.7, d: 2.45, curl: 0.16, paper: paperB, ink: inkB };

  desk(c, 5);
  slipShadow(c, theirs, lamp);
  laySlip(c, theirs);
  slipShadow(c, mine, lamp);
  laySlip(c, mine);
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.drawImage(lightMap(lamp, [{ p: [mine.x, 0, mine.z + 0.2], r: 4.6, rgb: '255,190,96', a: 0.7 }]), 0, 0);
  c.restore();
  const [sx, sy] = P([-2.4, 0, 4.4]);
  glow(c, sx, sy, 520, '255,190,120', 0.06, 0.3);

  // the gold coming out of nowhere: motes of light drawn in to the strokes from all the dark around
  const rand = prng(31);
  const [nx, ny] = P(slipAt(mine, 0.5, 0.45));
  soft(
    c,
    1.6,
    (g) => {
      g.lineCap = 'round';
      for (let i = 0; i < 170; i++) {
        const a = rand() * TAU;
        const u = Math.pow(rand(), 0.7);
        const d = 170 + u * 520;
        const x = nx + Math.cos(a) * d * 1.25;
        const y = ny + Math.sin(a) * d * 0.62 - u * 70;
        const len = 6 + (1 - u) * 30 * rand();
        const dx = (nx + Math.cos(a) * 190 - x) / (d * 1.2);
        const dy = (ny - y) / (d * 1.2);
        const lg = g.createLinearGradient(x, y, x + dx * len, y + dy * len);
        lg.addColorStop(0, `rgba(${GOLD},0)`);
        lg.addColorStop(1, `rgba(${GOLD},${(0.15 + rand() * 0.6) * (1 - u * 0.8)})`);
        g.strokeStyle = lg;
        g.lineWidth = 0.8 + rand() * 1.8;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + dx * len, y + dy * len);
        g.stroke();
      }
    },
    1,
    'lighter',
  );
  inkLight(c, mine, 1.25);
  // and rising off the figures, the light they shed
  for (let i = 0; i < 260; i++) {
    const u = rand();
    const [x, y] = P(slipAt(mine, 0.14 + rand() * 0.72, 0.25 + rand() * 0.4));
    const rise = Math.pow(u, 1.6) * 330;
    const r = 0.7 + Math.pow(rand(), 3) * 3;
    glow(c, x + (rand() - 0.5) * (30 + rise * 0.5), y - rise, r * 2.6, rand() < 0.4 ? EMBER : GOLD, (0.2 + rand() * 0.6) * (1 - u * 0.85));
  }
  glow(c, nx, ny, 620, EMBER, 0.07, 0.6);
  lampAir(c, lamp, 9);

  vignette(c, '6,3,1', 0.88, 780, 430);
  caption(c, ['So 10,000 dollars of new money now exists.'], SCRIM, '#fff1dc');
  grain(c, 0.05, 5);
}
