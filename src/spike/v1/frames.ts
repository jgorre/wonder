/**
 * Art direction v1: the frames, as pictures that know the time.
 *
 * Each frame is one painter, a pure function of the moment. The stills on the "v1 stills" tab
 * are the painter held at its key moment, with the caption painted in. The motion test
 * (./motion.ts) plays the same painter through the engine's shot pipeline, where the words are
 * the player's own.
 *
 * Every frame sits in the engine's atmosphere layer (src/engine/atmosphere.ts): a preset per
 * topic, and an intensity per shot that starts low and is turned up only for the spectacle.
 */
import { AIR, atmosphere, LOW } from '../../engine/atmosphere';
import { cached, circle, clamp, ease, H, hexMix, lerp, offscreen, prng, rgba, seg, W, type Ctx } from '../canvas';
import { glow, haze, streak } from '../lumen/kit';
import { BANK, caption, CHIP, quad, SERIF, tag, WORDS_24, WORDS_63, WORDS_BANK, type Pt, type Still } from './shared';

/** The moment a frame is painted at. */
export interface Moment {
  /** Backing-store pixels per stage unit. */
  k: number;
  /** Seconds on the shot's timeline. */
  t: number;
  /** Seconds on screen: drifts the air and breathes the camera. */
  life: number;
  /** A still: the camera is level and the caption is painted into the picture. */
  still?: boolean;
}

const WARM = { amber: '#FF9E2C', gold: '#FFCB6B', hot: '#FFF2D8' };

/** A camera that is never quite still: it breathes in and out a little and drifts a few pixels. */
function camera(c: Ctx, m: Moment, draw: () => void) {
  if (m.still) return draw();
  const s = 1.02 + 0.008 * Math.sin(m.life * 0.42);
  c.save();
  c.translate(W / 2 + 5 * Math.sin(m.life * 0.23), 330 + 3.5 * Math.sin(m.life * 0.31 + 1));
  c.scale(s, s);
  c.translate(-W / 2, -330);
  draw();
  c.restore();
}

/** Something painted once, on a canvas just large enough for it, and placed by its corner. */
interface Sprite {
  cv: HTMLCanvasElement;
  box: [x: number, y: number, w: number, h: number];
}
function sprite(key: string, k: number, box: Sprite['box'], draw: (g: Ctx) => void): Sprite {
  const cv = cached(`${key}-${Math.round(k * 100)}`, () => {
    const [cv, g] = offscreen(box[2] * k, box[3] * k);
    g.scale(k, k);
    g.translate(-box[0], -box[1]);
    draw(g);
    return cv;
  });
  return { cv, box };
}
const put = (c: Ctx, s: Sprite) => c.drawImage(s.cv, ...s.box);

// ---------------------------------------------------------------- 1 · pilot 2.4

/** When things happen in 2.4, in seconds. */
export const T24 = {
  seconds: 11,
  /** When each sentence appears. */
  cues: [0.3, 4.8],
  /** The geniuses start working, one at a time, this far apart. */
  work: 1.0,
  gap: 0.42,
  /** The army appears, dormant; then fires. */
  dormant: 4.6,
  fire: 6.0,
  /** The moment kept as the still. */
  key: 9.25,
};

const LX = 428;
const RX = 1172;
const CY24 = 322;
const R24 = 236;

/** The geniuses: about two dozen lights in a loose constellation, and the order they work in. */
const GENIUSES = (() => {
  const rand = prng(11);
  const stars: { x: number; y: number; s: number; turn: number; wake: number; ph: number }[] = [];
  for (let tries = 0; stars.length < 22 && tries < 4000; tries++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 212;
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d * 0.94;
    if (stars.some((q) => Math.hypot(q.x - x, q.y - y) < 68)) continue;
    stars.push({ x, y, s: 0.42 + rand() * 0.2, turn: 0, wake: rand(), ph: rand() * 6.28 });
  }
  // the order they work in jumps about: one mind at a time, never a sweep
  const order = stars.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((star, turn) => (stars[star].turn = turn));
  return stars;
})();

/** The army: thousands of points on a fine lattice, filling a disc. */
const CLERKS = (() => {
  const rand = prng(24);
  // (whole numbers, so the lattice sits cleanly on the pixels and does not shimmer)
  const STEP = 8;
  const ROW = 7;
  const pts: number[] = [];
  for (let j = -Math.ceil(R24 / ROW); j <= R24 / ROW; j++)
    for (let i = -Math.ceil(R24 / STEP) - 1; i <= R24 / STEP + 1; i++) {
      const x = i * STEP + (j & 1 ? STEP / 2 : 0);
      const y = j * ROW;
      const d = Math.hypot(x, y) / R24;
      if (d > 1) continue;
      // an even field that thins only at the very rim; no two clerks quite as bright
      const b = (0.74 + rand() * 0.26) * Math.min(1, (1 - d) / 0.07);
      pts.push(x, y, d, b, rand());
    }
  return { pts: new Float32Array(pts), n: pts.length / 5 };
})();
const LEVELS = 5;
/** The waves of work: which way they roll, how far apart the crests are, and how often one passes. */
const WAVE = { dir: [0.94, 0.342], angle: Math.atan2(0.342, 0.94), length: 300, every: 1.5 };

export function paint24(c: Ctx, m: Moment) {
  const { t, life, k } = m;
  const tf = t - T24.fire;
  /** How far the army has caught fire, as a whole. */
  const blaze = seg(tf, 0, 1.1, ease.out);
  const air = atmosphere(AIR.chip, {
    seed: 24,
    light: [W / 2 + 80, CY24],
    reach: 900,
    rings: [{ ring: [LX, CY24, R24 + 34] }, { ring: [RX, CY24, R24 + 34] }],
    clear: [[LX, CY24, R24 - 20], [RX, CY24, R24 + 10]],
    bloom: 0.5,
  });
  // the dial: low while the geniuses work, up for the blaze
  const at = { k, life, intensity: lerp(LOW, 0.5, seg(tf, 0, 1.6, ease.io)), glow: 0.15 + 0.85 * blaze };

  camera(c, m, () => {
    air.behind(c, at);

    // Right: the army. Thousands of tiny cool points. Dormant, then every one of them at once.
    const dormant = seg(t, T24.dormant, T24.dormant + 0.9, ease.out);
    if (dormant > 0) {
      const pad = 12;
      const dim = sprite('v1-clerks-dim', k, [RX - R24 - pad, CY24 - R24 - pad, (R24 + pad) * 2, (R24 + pad) * 2], (g) => {
        g.fillStyle = rgba(CHIP.line, 0.5);
        g.beginPath();
        for (let i = 0; i < CLERKS.n; i++) g.rect(RX + CLERKS.pts[i * 5] - 0.8, CY24 + CLERKS.pts[i * 5 + 1] - 0.8, 1.6, 1.6);
        g.fill();
      });
      c.save();
      c.globalAlpha = dormant * (1 - 0.6 * blaze);
      put(c, dim);
      c.restore();
    }
    if (tf > 0) {
      // the light of the whole field: each clerk's own small halo, painted once
      const pad = 40;
      const halo = sprite('v1-clerks-halo', k, [RX - R24 - pad, CY24 - R24 - pad, (R24 + pad) * 2, (R24 + pad) * 2], (g) => {
        for (let i = 0; i < CLERKS.n; i++) {
          const [x, y, , b, r] = CLERKS.pts.subarray(i * 5, i * 5 + 5);
          glow(g, RX + x, CY24 + y, 10, r < 0.5 ? CHIP.blue : CHIP.violet, 0.15 * b);
        }
      });
      haze(c, RX, CY24, R24 * 2.2, R24 * 2.2, CHIP.blue, 0.13 * blaze);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = blaze;
      put(c, halo);
      c.restore();

      // Every clerk, every frame. It catches from the middle outwards in a third of a second, then
      // work rolls across the field in waves: a crest of white, and never a dark trough.
      const paths: Path2D[] = Array.from({ length: LEVELS }, () => new Path2D());
      const P = CLERKS.pts;
      for (let i = 0; i < CLERKS.n; i++) {
        const x = P[i * 5];
        const y = P[i * 5 + 1];
        const since = tf - P[i * 5 + 2] * 0.34 - P[i * 5 + 4] * 0.14;
        if (since <= 0) continue;
        const on = since > 0.3 ? 1 : ease.out(since / 0.3);
        const crest = (0.5 + 0.5 * Math.cos(6.2832 * ((x * WAVE.dir[0] + y * WAVE.dir[1]) / WAVE.length - tf / WAVE.every))) ** 2;
        // the first instant overshoots, like a filament
        const strike = since < 0.9 ? 0.5 * (1 - since / 0.9) ** 2 : 0;
        const lit = on * P[i * 5 + 3] * Math.min(1, 0.36 + 0.64 * crest + strike);
        const level = Math.min(LEVELS - 1, Math.floor(lit * LEVELS));
        const side = 1.7 + 0.32 * level;
        paths[level].rect(RX + x - side / 2, CY24 + y - side / 2, side, side);
      }
      paths.forEach((path, level) => {
        const u = (level + 0.5) / LEVELS;
        c.fillStyle = rgba(hexMix(CHIP.pale, '#FFFFFF', u, LEVELS), Math.min(1, 0.45 + 0.75 * u));
        c.fill(path);
      });
      // it catches: a burst of light that opens from the middle and is gone in a second
      const burst = seg(tf, 0, 1.1, ease.out);
      haze(c, RX, CY24, R24 * (0.25 + 0.95 * burst), R24 * (0.25 + 0.95 * burst), CHIP.pale, 0.42 * (1 - burst) ** 1.5);
      // the crest of each wave glows: a soft bar of light lying along it, as long as the field is wide there
      const rolling = seg(tf, 0.5, 1.5, ease.io);
      for (let n = -2; n <= 2; n++) {
        const along = (n + ((tf / WAVE.every) % 1)) * WAVE.length;
        const chord = Math.sqrt(Math.max(0, R24 * R24 - along * along));
        if (chord < 30) continue;
        c.save();
        c.translate(RX + along * WAVE.dir[0], CY24 + along * WAVE.dir[1]);
        c.rotate(WAVE.angle);
        haze(c, 0, 0, WAVE.length * 0.42, chord * 1.02, CHIP.blue, 0.3 * rolling * (chord / R24));
        haze(c, 0, 0, WAVE.length * 0.2, chord * 0.96, CHIP.pale, 0.16 * rolling * (chord / R24));
        c.restore();
      }
    }

    // Left: the geniuses. Each one plainly brilliant, and only one of them working at a time.
    const cycle = GENIUSES.length * T24.gap;
    for (const g of GENIUSES) {
      const awake = seg(t, 0.15 + g.wake * 0.7, 0.9 + g.wake * 0.7, ease.out);
      if (awake <= 0) continue;
      // time since this one's turn last came round
      const first = T24.work + g.turn * T24.gap;
      const dt = t < first ? -1 : (t - first) % cycle;
      const pulse = dt < 0 ? 0 : dt < 0.16 ? ease.out(dt / 0.16) : 1 - ease.io(clamp((dt - 0.16) / 0.85));
      const e = awake * (0.62 + 0.03 * Math.sin(life * 0.9 + g.ph) + 0.7 * pulse);
      const s = g.s * (0.7 + 0.3 * awake);
      const x = LX + g.x;
      const y = CY24 + g.y;
      glow(c, x, y, 150 * s * (0.85 + 0.35 * pulse), WARM.amber, 0.34 * e);
      glow(c, x, y, 74 * s, WARM.gold, 0.8 * e);
      glow(c, x, y, 34 * s * (0.9 + 0.3 * pulse), WARM.hot, e);
      streak(c, x, y, 118 * s * (0.75 + 0.75 * pulse), 4.2, WARM.hot, 0.7 * e);
      streak(c, x, y, 3.4, 78 * s * (0.75 + 0.75 * pulse), WARM.hot, 0.45 * e);
      c.fillStyle = rgba('#FFFFFF', Math.min(1, awake * 1.4));
      circle(c, x, y, 7.5 * s * (0.9 + 0.25 * pulse));
      c.fill();
    }

    air.over(c, at);
    tag(c, 'A normal chip', LX, 612, '#E7C58E', 0.9 * seg(t, 0.5, 1.2));
    tag(c, 'An AI chip', RX, 612, CHIP.pale, 0.95 * seg(t, T24.dormant + 0.3, T24.dormant + 1));
  });
  if (m.still) caption(c, WORDS_24, CHIP.bg0, CHIP.ink);
  air.grain(c, at);
}

// ---------------------------------------------------------------- 2 · pilot 6.3

/** When things happen in 6.3, in seconds. */
export const T63 = {
  seconds: 11,
  cues: [0.2, 7.2],
  /** A floor takes this long to drop into place, and the next lands this much later. */
  fly: 0.32,
  each: 0.27,
  /** Data starts to leave the towers; the chip fills between these two moments. */
  flow: 4.7,
  fill: [5.5, 10],
  key: 11,
};

const CX = 800;
const CY = 418;
const S = 88;
const P = (x: number, y: number, z = 0): Pt => [CX + (x - y) * 0.866 * S, CY + (x + y) * 0.5 * S - z * S];
/** A box seen from the diorama angle: its top, its +y face (screen left) and its +x face (screen right). */
type Fill = string | CanvasGradient;
const box = (g: Ctx, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, top: Fill, left: Fill, right: Fill) => {
  quad(g, P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), left);
  quad(g, P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0), right);
  quad(g, P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), top);
};
const CZ = 0.26;
const [hx, hy] = P(0, 0, CZ);

/** Four towers, none quite like the next: how many floors, which floors are busy, when it starts to rise. */
interface Tower {
  x: number;
  y: number;
  side: 'x' | 'y';
  floors: number;
  busy: number[];
  start: number;
}
const TOWERS: Tower[] = [
  { x: -0.78, y: -2.75, side: 'y', floors: 13, busy: [2, 9], start: 0.7 },
  { x: 0.78, y: -2.75, side: 'y', floors: 9, busy: [5], start: 1.3 },
  { x: -2.75, y: -0.78, side: 'x', floors: 11, busy: [1, 6], start: 1.0 },
  { x: -2.75, y: 0.78, side: 'x', floors: 8, busy: [3], start: 1.6 },
];
const HALF = 0.37; // half a tower's footprint
const PLINTH = HALF + 0.07;
const Z0 = 0.06; // the plinth's height
const FLOOR = 0.105;
const GAP = 0.05;
const floorZ = (f: number) => Z0 + f * (FLOOR + GAP);
const LANES = [-0.24, -0.08, 0.08, 0.24];
/** A point on a tower's lane, u = 0 at the tower and 1 at the chip's edge. */
const lane = (t: Tower, j: number, u: number): Pt => {
  const from = -2.75 + HALF;
  const along = from + (-1 - from) * u;
  return t.side === 'y' ? P(t.x + LANES[j], along) : P(along, t.y + LANES[j]);
};

/** The thin silicon plate with the bridge's wiring, fading into darkness: painted once. */
const plate = (k: number) =>
  sprite('v1-plate', k, [0, 0, W, H], (g) => {
    const R = 3.9;
    box(g, -R, -R, R, R, -0.07, 0, '#15154A', '#0A0A2A', '#0E0E36');
    g.save();
    g.lineWidth = 1;
    g.strokeStyle = rgba(CHIP.line, 0.11);
    g.beginPath();
    for (let i = -R + 0.3; i < R; i += 0.3) {
      g.moveTo(...P(i, -R));
      g.lineTo(...P(i, R));
      g.moveTo(...P(-R, i));
      g.lineTo(...P(R, i));
    }
    g.stroke();
    g.strokeStyle = rgba(CHIP.line, 0.5);
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(...P(-R, R));
    g.lineTo(...P(R, R));
    g.lineTo(...P(R, -R));
    g.stroke();
    // the lanes that will carry data from each tower to the chip: dark until it flows
    g.strokeStyle = rgba(CHIP.pale, 0.16);
    g.lineWidth = 1.3;
    g.beginPath();
    for (const t of TOWERS)
      for (let j = 0; j < LANES.length; j++) {
        g.moveTo(...lane(t, j, 0));
        g.lineTo(...lane(t, j, 1));
      }
    g.stroke();
    g.restore();
    // the plate fades into darkness: no edge of the world, only where the light stops
    g.globalCompositeOperation = 'destination-in';
    g.translate(CX, CY + 10);
    g.scale(1, 0.58);
    const mask = g.createRadialGradient(0, 0, 0, 0, 0, 640);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.3, 'rgba(0,0,0,0.92)');
    mask.addColorStop(0.62, 'rgba(0,0,0,0.42)');
    mask.addColorStop(0.86, 'rgba(0,0,0,0.08)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mask;
    g.fillRect(-900, -900, 1800, 1800);
  });

/** One whole memory tower: thin floors on a plinth, with light in every gap between them. Painted once. */
const towerSprite = (t: Tower, n: number, k: number) => {
  const [bx, by] = P(t.x, t.y);
  const topZ = floorZ(t.floors) - GAP;
  return sprite(`v1-tower-${n}`, k, [bx - 130, by - topZ * S - 70, 260, topZ * S + 140], (g) => {
    const rand = prng(630 + n);
    // the plinth: a little wider than the tower, its near edges catching the light
    box(g, t.x - PLINTH, t.y - PLINTH, t.x + PLINTH, t.y + PLINTH, 0, Z0, '#34328F', '#1A1958', '#141347');
    g.strokeStyle = rgba(CHIP.pale, 0.5);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(...P(t.x - PLINTH, t.y + PLINTH, Z0));
    g.lineTo(...P(t.x + PLINTH, t.y + PLINTH, Z0));
    g.lineTo(...P(t.x + PLINTH, t.y - PLINTH, Z0));
    g.stroke();
    // the lit core seen through the gaps: hottest low down, where the data leaves
    const i = 0.04;
    const core = g.createLinearGradient(0, by - topZ * S, 0, by + 30);
    core.addColorStop(0, '#5F58D6');
    core.addColorStop(0.55, '#8480F0');
    core.addColorStop(1, '#C4C8FF');
    box(g, t.x - HALF + i, t.y - HALF + i, t.x + HALF - i, t.y + HALF - i, Z0, topZ - 0.02, core, core, core);
    for (let f = 0; f < t.floors; f++) {
      const z = floorZ(f);
      const last = f === t.floors - 1;
      // no two floors take the light quite alike
      const v = 0.82 + rand() * 0.3;
      // the face turned to the chip takes its light, more of it lower down; the other stays in shadow
      const lit = g.createLinearGradient(0, by - (z + FLOOR) * S, 0, by - z * S + 40);
      lit.addColorStop(0, rgba('#5049BE', v));
      lit.addColorStop(1, rgba('#2F2C8C', v));
      const shade = f / (t.floors - 1) > 0.5 ? '#0E0D30' : '#12113A';
      const top = last ? '#3F3CA4' : '#9A9CF0';
      // (the lit face sits over a dark one, so `v` dims it and does not let the core through)
      box(g, t.x - HALF, t.y - HALF, t.x + HALF, t.y + HALF, z, z + FLOOR, top, '#15143F', '#15143F');
      box(g, t.x - HALF, t.y - HALF, t.x + HALF, t.y + HALF, z, z + FLOOR, top, t.side === 'y' ? lit : shade, t.side === 'x' ? lit : shade);
      // a hairline of light along each floor's upper edge
      g.strokeStyle = rgba(CHIP.pale, last ? 0.75 : 0.34);
      g.lineWidth = last ? 1.3 : 0.8;
      g.beginPath();
      g.moveTo(...P(t.x - HALF, t.y + HALF, z + FLOOR));
      g.lineTo(...P(t.x + HALF, t.y + HALF, z + FLOOR));
      g.lineTo(...P(t.x + HALF, t.y - HALF, z + FLOOR));
      g.stroke();
    }
    // the lid: a darker cap with a small inset mark
    const m = HALF * 0.5;
    g.strokeStyle = rgba(CHIP.pale, 0.3);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(...P(t.x - m, t.y - m, topZ));
    g.lineTo(...P(t.x + m, t.y - m, topZ));
    g.lineTo(...P(t.x + m, t.y + m, topZ));
    g.lineTo(...P(t.x - m, t.y + m, topZ));
    g.closePath();
    g.stroke();
    // busy floors: the gap above them burns brighter, along the face turned to the chip
    for (const f of t.busy) {
      const z = floorZ(f) + FLOOR + GAP / 2;
      const [ax, ay] = t.side === 'y' ? P(t.x - HALF, t.y + HALF, z) : P(t.x + HALF, t.y - HALF, z);
      const [ex, ey] = P(t.x + HALF, t.y + HALF, z);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = rgba('#FFFFFF', 0.7);
      g.lineWidth = GAP * S * 0.9;
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(ex, ey);
      g.stroke();
      g.restore();
      streak(g, (ax + ex) / 2, (ay + ey) / 2, 52, 10, CHIP.pale, 0.4, Math.atan2(ey - ay, ex - ax));
    }
    // the glow of the gaps, over the tower
    const [mx, my] = P(t.x, t.y, topZ / 2);
    haze(g, mx, my, 120, 60 + topZ * S * 0.6, CHIP.violet, 0.06);
  });
};

const CHIP_BOX: Sprite['box'] = [CX - 210, CY - 140, 420, 290];
const C1 = 1;
const D = 0.8;
const dieGrid = (g: Ctx, a: number) => {
  g.strokeStyle = rgba('#1B1766', a);
  g.lineWidth = 1;
  g.beginPath();
  for (let n = 1; n < 8; n++) {
    const v = -D + (n * 2 * D) / 8;
    g.moveTo(...P(v, -D, CZ));
    g.lineTo(...P(v, D, CZ));
    g.moveTo(...P(-D, v, CZ));
    g.lineTo(...P(D, v, CZ));
  }
  g.stroke();
};
/** The chip: a low slab, its face dark. */
const chipDark = (k: number) =>
  sprite('v1-chip', k, CHIP_BOX, (g) => {
    const [px, py] = P(0, 0);
    const shadow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, 'rgba(2,2,14,0.62)');
    shadow.addColorStop(0.7, 'rgba(2,2,14,0.4)');
    shadow.addColorStop(1, 'rgba(2,2,14,0)');
    g.save();
    g.translate(px, py + 10);
    g.scale(205, 118);
    g.fillStyle = shadow;
    circle(g, 0, 0, 1);
    g.fill();
    g.restore();
    box(g, -C1, -C1, C1, C1, 0, CZ, '#2D2B86', '#141446', '#1C1B5C');
    quad(g, P(-D, -D, CZ), P(D, -D, CZ), P(D, D, CZ), P(-D, D, CZ), '#252277');
    dieGrid(g, 0.55);
    g.strokeStyle = rgba(CHIP.pale, 0.4);
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(...P(-C1, C1, CZ));
    g.lineTo(...P(C1, C1, CZ));
    g.lineTo(...P(C1, -C1, CZ));
    g.stroke();
  });
/** The same face, alight: laid over the dark one as it fills. */
const chipLit = (k: number) =>
  sprite('v1-chip-lit', k, CHIP_BOX, (g) => {
    const die = g.createRadialGradient(hx, hy, 0, hx, hy, 150);
    die.addColorStop(0, '#D6D2FF');
    die.addColorStop(0.3, '#8E84FF');
    die.addColorStop(1, '#4038B4');
    quad(g, P(-D, -D, CZ), P(D, -D, CZ), P(D, D, CZ), P(-D, D, CZ), die);
    dieGrid(g, 0.4);
    g.strokeStyle = rgba(CHIP.hot, 0.7);
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(...P(-C1, C1, CZ));
    g.lineTo(...P(C1, C1, CZ));
    g.lineTo(...P(C1, -C1, CZ));
    g.stroke();
  });

/** The streams: three particles a lane, each with its own place in the queue. */
const STREAM = (() => {
  const rand = prng(63);
  return TOWERS.map(() => LANES.map(() => [0, 1, 2].map((n) => (n + 0.1 + rand() * 0.8) / 3)));
})();
const STREAM_EVERY = 1.3;

export function paint63(c: Ctx, m: Moment) {
  const { t, life, k } = m;
  const fill = seg(t, T63.fill[0], T63.fill[1], ease.sine);
  // a circle on the ground is this ellipse on screen
  const ground = (rho: number) => ({ ring: [CX, CY, rho * S * 1.2247] as [number, number, number], squash: 0.5774 });
  const air = atmosphere(AIR.chip, { seed: 63, light: [hx, hy], reach: 720, rings: [ground(4.75), ground(6.4)], bloom: 0.45 });
  const at = { k, life, intensity: lerp(LOW, 0.5, fill), glow: 0.25 + 0.75 * fill };

  camera(c, m, () => {
    air.behind(c, at);
    const arrive = seg(t, 0, 0.9, ease.out);
    c.save();
    c.globalAlpha = arrive;
    put(c, plate(k));
    c.restore();

    // The towers rise: a plinth, then floor after floor dropping into place, each lighting as it lands.
    const order = TOWERS.map((tw, n) => [tw, n] as const).sort(([a], [b]) => a.x + a.y - (b.x + b.y));
    for (const [tw, n] of order) {
      const base = seg(t, tw.start - 0.5, tw.start, ease.out);
      if (base <= 0) continue;
      const first = tw.start + T63.fly; // when floor 0 lands
      const landed = t < first ? 0 : Math.min(tw.floors, Math.floor((t - first) / T63.each) + 1);
      const sp = towerSprite(tw, n, k);
      const [bx, by] = P(tw.x, tw.y);
      // its shadow on the plate grows with it
      const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadow.addColorStop(0, rgba('#02020E', 0.5 * base * (0.4 + (0.6 * landed) / tw.floors)));
      shadow.addColorStop(1, rgba('#02020E', 0));
      c.save();
      c.translate(bx, by + 4);
      c.scale(96, 52);
      c.fillStyle = shadow;
      circle(c, 0, 0, 1);
      c.fill();
      c.restore();

      c.save();
      c.globalAlpha = base;
      if (landed === tw.floors) put(c, sp);
      else {
        // what has landed so far: the finished tower, cut off along the top edge of its highest floor
        const h = landed ? HALF : PLINTH;
        const zt = landed ? floorZ(landed) - GAP : Z0;
        const a = P(tw.x - h, tw.y + h, zt);
        const b = P(tw.x + h, tw.y + h, zt);
        const d = P(tw.x + h, tw.y - h, zt);
        const [sx, sy, sw, sh] = sp.box;
        c.save();
        c.beginPath();
        c.moveTo(sx, a[1]);
        c.lineTo(...a);
        c.lineTo(...b);
        c.lineTo(...d);
        c.lineTo(sx + sw, d[1]);
        c.lineTo(sx + sw, sy + sh);
        c.lineTo(sx, sy + sh);
        c.closePath();
        c.clip();
        put(c, sp);
        c.restore();
        quad(c, P(tw.x - h, tw.y - h, zt), P(tw.x + h, tw.y - h, zt), b, a, landed ? '#3F3CA4' : '#34328F');
        c.strokeStyle = rgba(CHIP.pale, 0.6);
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...b);
        c.lineTo(...d);
        c.stroke();
        // the floor on its way down: it falls, and is solid by the time it arrives
        const u = (t - (first + landed * T63.each - T63.fly)) / T63.fly;
        if (u > 0) {
          const z = floorZ(landed) + (1 - ease.quadIn(u)) * 0.46;
          c.globalAlpha = base * seg(u, 0, 0.4);
          const lit = '#4A44B4';
          box(c, tw.x - HALF, tw.y - HALF, tw.x + HALF, tw.y + HALF, z, z + FLOOR, '#3F3CA4', tw.side === 'y' ? lit : '#12113A', tw.side === 'x' ? lit : '#12113A');
        }
      }
      c.restore();
      // a floor that has just landed lights the gap under it, and the light settles
      for (let f = Math.max(0, landed - 3); f < landed; f++) {
        const flash = 1 - seg(t - (first + f * T63.each), 0, 0.5, ease.out);
        if (flash <= 0) continue;
        const z = floorZ(f) - GAP / 2;
        const a = P(tw.x - HALF, tw.y + HALF, z);
        const b = P(tw.x + HALF, tw.y + HALF, z);
        const d = P(tw.x + HALF, tw.y - HALF, z);
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = rgba('#FFFFFF', 0.6 * flash);
        c.lineWidth = GAP * S;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...b);
        c.lineTo(...d);
        c.stroke();
        c.restore();
        glow(c, b[0], b[1], 60, CHIP.pale, 0.32 * flash);
      }
    }

    // The chip: dark at first, with only a pilot light in its core.
    c.save();
    c.globalAlpha = arrive;
    put(c, chipDark(k));
    c.globalAlpha = arrive * (0.1 + 0.9 * fill);
    put(c, chipLit(k));
    c.restore();
    const core = arrive * (0.07 + 0.93 * fill) * (1 + 0.025 * Math.sin(life * 2.1));
    haze(c, hx, hy, 480, 270, CHIP.violet, 0.14 * core);
    haze(c, hx, hy, 230, 132, CHIP.blue, 0.26 * core);
    streak(c, hx, hy, 110, 62, CHIP.hot, 0.5 * core);
    streak(c, hx, hy, 46, 26, '#FFFFFF', 0.9 * core);
    streak(c, hx, hy, 180 + 340 * fill, 6, CHIP.pale, 0.36 * core);

    // Data: the lanes light from the towers to the chip, then particles stream down them.
    const open = seg(t, T63.flow, T63.flow + 0.7, ease.io);
    if (open > 0) {
      c.save();
      c.lineCap = 'round';
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba(CHIP.pale, 0.3);
      c.lineWidth = 1.3;
      c.beginPath();
      for (const tw of TOWERS)
        for (let j = 0; j < LANES.length; j++) {
          c.moveTo(...lane(tw, j, 0));
          c.lineTo(...lane(tw, j, open));
        }
      c.stroke();
      TOWERS.forEach((tw, n) =>
        LANES.forEach((_, j) => {
          for (const wait of STREAM[n][j]) {
            const raw = (t - T63.flow - 0.35) / STREAM_EVERY - wait;
            if (raw < 0) continue;
            const u0 = raw % 1;
            // pulled in: slow off the tower, fast into the chip
            const u = u0 ** 1.5;
            const a = seg(u0, 0, 0.14) * (1 - seg(u0, 0.9, 1));
            const [x, y] = lane(tw, j, u * 0.985);
            const [tx, ty] = lane(tw, j, Math.max(0, u - 0.1 - 0.22 * u));
            const tail = c.createLinearGradient(tx, ty, x, y);
            tail.addColorStop(0, rgba(CHIP.pale, 0));
            tail.addColorStop(1, rgba(CHIP.hot, 0.9 * a));
            c.strokeStyle = tail;
            c.lineWidth = 2.2;
            c.beginPath();
            c.moveTo(tx, ty);
            c.lineTo(x, y);
            c.stroke();
            glow(c, x, y, 20, CHIP.pale, 0.9 * a);
            c.fillStyle = rgba('#FFFFFF', a);
            circle(c, x, y, 2.4);
            c.fill();
          }
        }),
      );
      c.restore();
    }
    air.over(c, at);
  });
  if (m.still) caption(c, WORDS_63, CHIP.bg0, CHIP.ink);
  air.grain(c, at);
}

// ---------------------------------------------------------------- 3 · bank (a still)

export function paintBank(c: Ctx, m: Moment) {
  const COLW = 300;
  const XS = [W / 2 - 240, W / 2 + 240]; // column centres
  const BASE = 566;
  const OLD = 206;
  const NEW = 104;
  const ny = BASE - OLD - 10 - NEW;
  const my = ny + NEW / 2;

  // the bank's air: lamplight and the ruled lines of the books. Low, with motes because money has appeared.
  const air = atmosphere(AIR.bank, { seed: 11, light: [W / 2, my], reach: 800, bloom: 0.5 });
  const at = { k: m.k, life: m.life, money: 1 };
  air.behind(c, at);

  // What was already on the books: one calm slab a side, the same height, lit from above by the new money.
  for (const x of XS) {
    const fill = c.createLinearGradient(0, BASE - OLD, 0, BASE);
    fill.addColorStop(0, '#3B5330');
    fill.addColorStop(0.16, '#17402E');
    fill.addColorStop(1, '#0B2218');
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x - COLW / 2, BASE - OLD, COLW, OLD, 12);
    c.fill();
    const edge = c.createLinearGradient(x - COLW / 2, 0, x + COLW / 2, 0);
    edge.addColorStop(0, rgba(BANK.gold, 0));
    edge.addColorStop(0.5, rgba(BANK.hot, 0.55));
    edge.addColorStop(1, rgba(BANK.gold, 0));
    c.fillStyle = edge;
    c.fillRect(x - COLW / 2 + 12, BASE - OLD, COLW - 24, 1.2);
  }

  // The new 10,000: on both sides at once, and the only light there is. A calm flash:
  // a hot heart, a long flare through both, a wide warm fall-off.
  // (on green, yellow light turns lime: the fall-off is a deep orange, so it stays gold)
  const EMBER = '#FF7A1A';
  streak(c, W / 2, my, 1000, 22, EMBER, 0.75);
  streak(c, W / 2, my, 600, 4.5, BANK.hot, 0.7);
  for (const x of XS) {
    glow(c, x, my, 500, EMBER, 0.72);
    glow(c, x, my, 260, BANK.amber, 0.42);
    streak(c, x, my, 4, 210, BANK.hot, 0.32);
    const fill = c.createRadialGradient(x, my, 0, x, my, COLW * 0.62);
    fill.addColorStop(0, '#FFDF9C');
    fill.addColorStop(0.5, '#F2B244');
    fill.addColorStop(1, '#D98A1E');
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x - COLW / 2, ny, COLW, NEW, 12);
    c.fill();
  }

  air.over(c, at);
  // the number goes on after the bloom, so it stays ink on gold
  for (const x of XS) {
    c.save();
    c.font = `560 50px ${SERIF}`;
    c.letterSpacing = '0.2px';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#3A2203';
    c.fillText('10,000', x, my + 17);
    c.restore();
  }
  // which side is which: the loan is something the bank owns, the deposit something it owes
  tag(c, 'A new loan', XS[0] - COLW / 2 - 28, my + 5, BANK.hot, 0.95, 'right');
  tag(c, 'A new deposit', XS[1] + COLW / 2 + 28, my + 5, BANK.hot, 0.95, 'left');
  tag(c, 'What the bank owns', XS[0], BASE + 44, BANK.dim, 0.95);
  tag(c, 'What it owes', XS[1], BASE + 44, BANK.dim, 0.95);
  caption(c, WORDS_BANK, BANK.bg0, BANK.ink);
  air.grain(c, at);
}

/** Round 3 of the stills: each frame held at its key moment. */
export const ROUND3: Still[] = [
  {
    id: 'r3-pilot-2.4',
    name: 'Pilot 2.4 · round 3',
    note: 'About two dozen brilliant warm lights; thousands of distinct cool points.',
    paint: (c, env) => paint24(c, { k: env.k, t: T24.key, life: 0, still: true }),
  },
  {
    id: 'r3-pilot-6.3',
    name: 'Pilot 6.3 · round 3',
    note: 'As round 2, with the air turned down: the chip preset, no warm orbs.',
    paint: (c, env) => paint63(c, { k: env.k, t: T63.key, life: 0, still: true }),
  },
  {
    id: 'r3-bank',
    name: 'Bank · round 3',
    note: 'The bank preset: lamplight, ledger lines, gold motes. Loan and deposit labelled. Placeholder words.',
    paint: (c, env) => paintBank(c, { k: env.k, t: 0, life: 0, still: true }),
  },
];
