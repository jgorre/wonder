/**
 * Chapter 4: the cap comes off. Thick magma traps its gas; the mountain's own side was the
 * cap; when it slid away the bubbles tore the magma into ash.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, hexMix, lerp, prng, rgba, seg, type Ctx } from '../../../../src/engine/draw';
import { bead, during, glow, haze, letGo, lightLine, pulse, spark } from '../../../../src/engine/house-kit';
import { COLD, stage, V } from '../../look';
import { ashColumn, burst, patch, scatter } from '../ash';
import { blast } from '../blast';
import { BOTTLE, bubble, cap, vessel } from '../bottle';
import { drop, melt, riser } from '../earth';
import { globe, LIGHTS, onGlobe, type GlobeNow } from '../globe';
import { label, labelOf, plan } from '../kit';
import { ground, MT, mountain, outline, tremor, VENT } from '../mountain';
import { AT, FALLEN, place } from '../ch1/shots';

type Pt = [number, number];
const COLDLINE = { ...V, halo: COLD.pale, pale: COLD.snow, hot: '#FFFFFF' };

// ---------------------------------------------------------------- 4.1

export const T41 = plan('4.1', { lead: 0.8, gap: [0.7, 0.8], tail: 2.8 });
/** The two pools: runny on the left, thick on the right. */
const POOL = { y: 250, w: 420, d: 250 };
const RUNNY = 440;
const THICK = 1160;
/** How deep a pool is, `u` (-1..1) across it. */
const depth = (u: number) => POOL.d * 0.86 * Math.max(0, 1 - u * u) ** 0.45;

function pool(c: Ctx, x: number, top: (xx: number) => number, colors: [string, string, string], a: number, lit: number) {
  if (a <= 0.003) return;
  const shape = () => {
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const u = -1 + i / 30;
      const xx = x + (u * POOL.w) / 2;
      if (i) c.lineTo(xx, top(xx));
      else c.moveTo(xx, top(xx));
    }
    for (let i = 60; i >= 0; i--) {
      const u = -1 + i / 30;
      c.lineTo(x + (u * POOL.w) / 2, POOL.y + depth(u));
    }
    c.closePath();
  };
  c.save();
  c.globalAlpha *= a;
  glow(c, x, POOL.y + 90, 420, V.halo, 0.3 * lit);
  const g = c.createLinearGradient(0, POOL.y - 10, 0, POOL.y + POOL.d * 0.86);
  g.addColorStop(0, colors[0]);
  g.addColorStop(0.5, colors[1]);
  g.addColorStop(1, colors[2]);
  c.fillStyle = g;
  shape();
  c.fill();
  // the rock that holds it
  c.strokeStyle = rgba(V.line, 0.55);
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(x - POOL.w / 2 - 70, POOL.y);
  c.lineTo(x - POOL.w / 2, POOL.y);
  for (let i = 0; i <= 60; i++) {
    const u = -1 + i / 30;
    c.lineTo(x + (u * POOL.w) / 2, POOL.y + depth(u));
  }
  c.lineTo(x + POOL.w / 2 + 70, POOL.y);
  c.stroke();
  c.restore();
}

/** A pool not yet spoken of: the same colours, banked down to embers. */
const unlit = (colors: [string, string, string], lit: number) => colors.map((k, i) => hexMix(hexMix(k, '#4A1C0C', 0.72 - 0.1 * i), k, lit)) as [string, string, string];

const FREE = (() => {
  const rand = prng(9);
  return Array.from({ length: 15 }, () => ({ u: rand() * 1.5 - 0.75, every: 2.6 + rand() * 1.8, phase: rand(), r: 6 + rand() * 7 }));
})();
const TRAPPED = scatter(
  (x, y) => Math.abs(x) < POOL.w / 2 - 22 && y > 22 && y < depth(x / (POOL.w / 2)) - 20,
  [-POOL.w / 2, 0, POOL.w / 2, POOL.d],
  31,
  23,
);

export function paint41(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.2, 1.5, ease.io);
  // each is lit while it is the one spoken of; afterwards both are, side by side
  const runny = seg(t, T41.cues[1] - 0.3, T41.cues[1] + 0.9, ease.io);
  const thick = seg(t, T41.cues[2] - 0.3, T41.cues[2] + 0.9, ease.io);
  const since = t - T41.cues[1];
  // "with far more gas": they crowd in, and swell
  const crowd = seg(t, T41.cues[2] + 1.8, T41.cues[2] + 4.6, ease.io);
  const swell = seg(t, T41.cues[2] + 3.4, T41.ends[2] + 1.6, ease.io);
  stage(c, f, { glow: 0.5 + 0.2 * thick, bloom: 0.25 }, () => {
    // runny: a surface that moves, bubbles that rise and are gone
    const wave = (xx: number) => POOL.y + 3.5 * runny * Math.sin(xx * 0.03 + f.film * 1.6) * Math.sin(((xx - RUNNY) / POOL.w + 0.5) * Math.PI);
    pool(c, RUNNY, wave, unlit([V.hot, V.pale, V.halo], runny), here, runny);
    if (since > 0) {
      for (const b of FREE) {
        const life = since / b.every - b.phase;
        if (life < 0) continue;
        const u = life % 1;
        const x = RUNNY + (b.u * POOL.w) / 2 + Math.sin(u * 9 + b.phase * 7) * 5;
        const from = POOL.y + depth(b.u) - b.r - 8;
        const rises = seg(u, 0, 0.78);
        const y = lerp(from, POOL.y + b.r * 0.2, rises ** 1.3);
        if (u < 0.78) bubble(c, x, y, b.r * (0.6 + 0.4 * rises), here * seg(u, 0, 0.1), 1);
        else {
          // it pops: a ring that opens above the surface, and is gone
          const pop = seg(u, 0.78, 1);
          c.strokeStyle = rgba(V.pale, 0.8 * here * (1 - pop) ** 1.5);
          c.lineWidth = 1.6;
          c.beginPath();
          c.ellipse(x, POOL.y - 4 - 16 * pop, b.r * (1 + 1.4 * pop), b.r * 0.5 * (1 + 1.4 * pop), 0, Math.PI, Math.PI * 2);
          c.stroke();
        }
      }
    }
    // thick: bubbles that crowd, swell and cannot get out; its top is pushed up
    const dome = (xx: number) => POOL.y - 20 * swell * Math.cos((((xx - THICK) / POOL.w) * Math.PI) / 1) ** 2;
    pool(c, THICK, dome, unlit([V.halo, '#D8471A', '#8A2A14'], thick), here, thick);
    TRAPPED.forEach((b, i) => {
      const born = seg(crowd, (i % 9) / 12, (i % 9) / 12 + 0.25, ease.io);
      const r = b.room * lerp(0.34, 1.0, swell) * born;
      const lift = -14 * swell * (1 - b.at[1] / POOL.d);
      bubble(c, THICK + b.at[0] + Math.sin(f.film * 1.1 + i) * 0.8, POOL.y + b.at[1] + lift, r, here, 1);
    });
    label(c, f, 'Hawaii', RUNNY, POOL.y + POOL.d + 28, here * runny, 'center');
    label(c, f, 'St. Helens', THICK, POOL.y + POOL.d + 28, here * thick, 'center');
  });
}

// ---------------------------------------------------------------- 4.2

export const T42 = plan('4.2', { lead: 0.6, gap: [0.6, 0.8, 1.0], tail: 2.8 });
/** "like the cap on a bottle": the bottle, small, beside the mountain. */
const ECHO = { x: 196, y: AT.y, s: 0.4 };
const CAPPED = T42.cues[1] + 2.4;
/** "Then the side slid away." */
const SLIDES = T42.cues[2] + 0.5;
/** The magma packed in the bulge: where its bubbles are (about the mountain's foot). */
const POCKET = { x: 0.2 * MT.w + 4, y: -0.4 * MT.h };
const PACKED = scatter(
  (x, y) => {
    const dx = x - POCKET.x;
    const dy = y - POCKET.y;
    const rx = dx * Math.cos(0.55) - dy * Math.sin(0.55);
    const ry = dx * Math.sin(0.55) + dy * Math.cos(0.55);
    return (rx / 56) ** 2 + (ry / 31) ** 2 < 1;
  },
  [POCKET.x - 70, POCKET.y - 60, POCKET.x + 70, POCKET.y + 60],
  15,
  29,
);

export function paint42(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.3, ease.io);
  const capped = seg(t, CAPPED, CAPPED + 1.2, ease.io);
  const slide = seg(t, SLIDES, SLIDES + 3.0, ease.sine);
  const open = seg(t, SLIDES + 1.2, SLIDES + 3.4, ease.io);
  stage(c, f, { glow: 0.5 + 0.25 * open, bloom: 0.25 }, () => {
    c.save();
    c.globalAlpha *= here;
    place(c, f, { bulge: 1, slide, xray: 1, heat: lerp(0.9, 1, open), rise: 1, crack: capped * (1 - seg(t, SLIDES - 0.1, SLIDES + 0.2)) }, { shaking: 0.5 * pulse(t, SLIDES, SLIDES + 3.0) }, () => {
      // packed with gas: the bubbles in it, swelling once it is open to the air
      PACKED.forEach((b, i) => bubble(c, b.at[0], b.at[1], b.room * lerp(0.5, 1.02, open) * (0.9 + 0.1 * Math.sin(f.film * 2 + i)), 1, 1));
    });
    c.restore();
    // the same thing, small: a bottle, and its cap
    if (capped > 0.003) {
      c.save();
      c.globalAlpha *= capped;
      c.translate(ECHO.x, ECHO.y);
      c.scale(ECHO.s, ECHO.s);
      c.translate(-BOTTLE.x, -BOTTLE.base);
      vessel(c, { px: ECHO.s, clock: f.film });
      cap(c, { lift: seg(t, SLIDES, SLIDES + 1.6, ease.io), px: ECHO.s, clock: f.film, glint: 1 - 0.5 * slide });
      c.restore();
    }
  });
}

// ---------------------------------------------------------------- 4.3

export const T43 = plan('4.3', { lead: 0.8, gap: [0.9], tail: 3.2 });
const AT43: Pt = [800, 330];
/** "...tore the magma apart." */
const TEARS = T43.cues[0] + 1.9;

export function paint43(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.0, ease.io);
  const swell = seg(t, T43.cues[0] + 0.1, TEARS + 0.1, ease.in);
  const since = t - TEARS;
  stage(c, f, { glow: 0.6 + 0.25 * seg(since, 0, 0.8) * (1 - seg(since, 1.5, 5)), bloom: 0.25 }, () => {
    patch(c, AT43[0], AT43[1], swell, here * (1 - seg(since, 0, 0.3)), f.film);
    burst(c, AT43[0], AT43[1], since, f.film);
  });
}

// ---------------------------------------------------------------- 4.4

export const T44 = plan('4.4', { lead: 1.0, gap: [0.8], tail: 4.2 });
/** Far away: the mountain, small, low in the frame. */
const FAR = { x: 600, y: 608, s: 0.25 };
/** How high the column climbs, in stage units. */
const HIGH = 500;
const BLASTS = T44.cues[0] + 0.4;
const CLIMBS = T44.cues[1] + 0.3;

export function paint44(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.1, ease.io);
  const since = t - CLIMBS;
  const grown = seg(since, 0, 5.2, ease.out);
  const spread = seg(since, 3.4, 9.5, ease.io);
  const vx = FAR.x + VENT[0] * FAR.s;
  const vy = FAR.y + VENT[1] * FAR.s;
  stage(c, f, { glow: 0.45, bloom: 0.22 }, () => {
    ground(c, FAR.x + 100, FAR.y, 900, here);
    c.save();
    c.globalAlpha *= here;
    // the column, behind the mountain
    c.save();
    c.translate(vx - 6, vy + 6);
    ashColumn(c, HIGH, since, grown, spread, f.film);
    c.restore();
    c.translate(FAR.x, FAR.y);
    c.scale(FAR.s, FAR.s);
    mountain(c, { ...FALLEN, px: FAR.s, film: f.film });
    c.beginPath();
    c.rect(-4000, -4000, 8000, 4000);
    c.clip();
    c.translate(...VENT);
    blast(c, t - BLASTS, f.film, FAR.s, 0.9 * (1 - 0.45 * seg(since, 0.5, 4)));
    c.restore();
    // how high: the script's figure, at its top
    const measured = seg(since, 4.4, 5.6, ease.io) * here;
    if (measured > 0.003) {
      const x = vx + 330;
      c.save();
      c.strokeStyle = rgba(V.dim, 0.6 * measured);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x - 8, vy - HIGH);
      c.lineTo(x, vy - HIGH);
      c.lineTo(x, FAR.y);
      c.lineTo(x - 8, FAR.y);
      c.stroke();
      c.restore();
      label(c, f, labelOf('4.4'), x + 18, vy - HIGH + 8, measured, 'left', V.ink, 20);
    }
  });
}

// ---------------------------------------------------------------- 4.5

export const T45 = plan('4.5', { lead: 2.4, tail: 4.6 });
/** The flattened forest: trunks lying where the blast laid them, all one way. */
const FOREST = (() => {
  const rand = prng(57);
  const lines: { x: number; y: number; len: number; angle: number; lit: number; stump: boolean }[] = [];
  const ROWS = 12;
  for (let r = 0; r < ROWS; r++) {
    const near = r / (ROWS - 1);
    const y = lerp(236, 610, near ** 1.25);
    const scale = lerp(0.32, 1.2, near);
    const n = Math.round(lerp(34, 13, near));
    for (let i = 0; i < n; i++) {
      const x = ((i + rand()) / n) * 1760 - 80;
      lines.push({
        x,
        y: y + (rand() - 0.5) * 22 * scale,
        len: 74 * scale * (0.6 + 0.7 * rand()),
        angle: (y - 430) * 0.00035 + (x - 800) * 0.00006 + (rand() - 0.5) * 0.13,
        lit: 0.5 + 0.5 * rand(),
        stump: rand() < 0.55,
      });
    }
  }
  return lines.map((l) => ({ ...l, scale: l.len / 74 }));
})();

export function paint45(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.3, 2.8, ease.io);
  stage(c, f, { intensity: 0.12, glow: 0.12, bloom: 0.2 }, () => {
    haze(c, 800, 430, 900, 300, COLD.deep, 0.22 * here);
    c.save();
    c.lineCap = 'round';
    for (const l of FOREST) {
      // faintly lit: most where the frame's light falls, less towards its edges
      const fall = 1 - 0.6 * clamp(Math.abs(l.x - 800) / 900) ** 1.5;
      const a = here * l.lit * fall * (0.2 + 0.36 * clamp(l.scale));
      c.strokeStyle = rgba(COLD.pale, a);
      c.lineWidth = 1 + 1.6 * l.scale;
      c.beginPath();
      c.moveTo(l.x, l.y);
      c.lineTo(l.x + Math.cos(l.angle) * l.len, l.y + Math.sin(l.angle) * l.len);
      c.stroke();
      if (l.stump) {
        c.strokeStyle = rgba(COLD.pale, a * 0.8);
        c.beginPath();
        c.moveTo(l.x - 5 * l.scale, l.y + 1);
        c.lineTo(l.x - 5 * l.scale, l.y - 7 * l.scale);
        c.stroke();
      }
    }
    c.restore();
  });
}

// ---------------------------------------------------------------- 4.6

export const T46 = plan('4.6', { lead: 0.8, gap: [0.7, 0.7, 0.7], tail: 3.2 });
/** The journey's places: where the rock gets wet and melts, rises, fills with bubbles, and comes out. */
const END = { x: 1226, y: 300, s: 0.36 };
const WAY: Pt[] = [
  [110, 600],
  [330, 566],
  [650, 486],
  [1000, 404],
  [END.x + POCKET.x * END.s, END.y + POCKET.y * END.s],
];
const PER = 40;
const LINE: Pt[] = (() => {
  const pts: Pt[] = [];
  const at = (i: number) => WAY[clamp(i, 0, WAY.length - 1)];
  for (let k = 0; k < WAY.length - 1; k++) {
    const [p0, p1, p2, p3] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    for (let i = 0; i < PER; i++) {
      const u = i / PER;
      const h = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * u + (2 * a - 5 * b + 4 * cc - d) * u * u + (-a + 3 * b - 3 * cc + d) * u * u * u);
      pts.push([h(p0[0], p1[0], p2[0], p3[0]), h(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  pts.push(WAY[WAY.length - 1]);
  return pts;
})();
/** When the line's head is at each place. */
const HEAD: [number, number][] = [
  [T46.cues[0] + 0.5, 0],
  [T46.cues[1] + 0.2, 0.25],
  [T46.cues[1] + 2.5, 0.5],
  [T46.cues[2] + 0.5, 0.75],
  [T46.cues[3] + 0.5, 1],
];
const headAt = (t: number) => {
  if (t <= HEAD[0][0]) return 0;
  for (let i = 1; i < HEAD.length; i++) {
    if (t <= HEAD[i][0]) return lerp(HEAD[i - 1][1], HEAD[i][1], ease.sine((t - HEAD[i - 1][0]) / (HEAD[i][0] - HEAD[i - 1][0])));
  }
  return 1;
};
const BUBBLY = scatter((x, y) => Math.hypot(x, y) < 37, [-40, -40, 40, 40], 18, 7);

export function paint46(c: Ctx, f: Frame) {
  const { t } = f;
  const u = headAt(t);
  const lit = (k: number) => seg(u, k - 0.03, k + 0.03, ease.io);
  // "when the pressure lets go, the gas drives it out"
  const lets = HEAD[4][0];
  const slide = seg(t, lets + 0.1, lets + 1.7, ease.sine);
  const since = t - (lets + 1.5);
  stage(c, f, { glow: 0.45 + 0.2 * u, bloom: 0.25 }, () => {
    // where it ends: the mountain, small, on its ground
    const there = seg(t, 0.2, 1.6, ease.io);
    ground(c, END.x + 20, END.y, 360, there);
    c.save();
    c.globalAlpha *= there;
    c.translate(END.x, END.y);
    c.scale(END.s, END.s);
    mountain(c, { bulge: 1, slide, xray: lit(1), heat: lit(1), rise: 1, px: END.s, film: f.film });
    c.beginPath();
    c.rect(-4000, -4000, 8000, 4000);
    c.clip();
    c.translate(...VENT);
    blast(c, since, f.film, END.s, 0.85);
    c.restore();
    // the one slow line of light
    if (u > 0) lightLine(c, V, LINE, u, 0.9, 'beam');
    // wet rock melting
    drop(c, WAY[1][0], WAY[1][1] - 74, 16, seg(t, HEAD[0][0], HEAD[0][0] + 1) * (1 - 0.4 * lit(0.25)));
    melt(c, WAY[1][0], WAY[1][1], 34, 25, 0.75, lit(0.25), f.film, 0.08, 1);
    // rising
    riser(c, WAY[2][0], WAY[2][1], 23, 0.85, lit(0.5), f.film, 2);
    // bubbles forming
    const b = lit(0.75);
    melt(c, WAY[3][0], WAY[3][1], 46, 46, 0.9, b, f.film, 0.04, 3);
    BUBBLY.forEach((q, i) => bubble(c, WAY[3][0] + q.at[0], WAY[3][1] + q.at[1], q.room * 0.95 * seg(u, 0.75, 0.86 + (i % 4) * 0.03), b, 1));
  });
}

// ---------------------------------------------------------------- 4.7 and 4.8

export const T47 = plan('4.7', { lead: 1.2, gap: [0.8, 0.9], tail: 2.8 });
const BALL = { x: 800, y: 326, r: 262 };
/** It turns slowly, the way the Earth does: this many degrees a second. */
const TURNS = 5.2;
const lonAt = (t: number) => -152 - TURNS * t;

export function paint47(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.6, ease.io);
  // "they shake, and they swell"
  const signs = T47.cues[2] + 1.6;
  const g: GlobeNow = {
    ...BALL,
    lon: lonAt(t),
    a: here,
    clock: f.film,
    lights: seg(t, T47.cues[0] - 0.3, T47.cues[0] + 1.6, ease.io),
    shake: during(t, signs, T47.seconds + 1, 0.7, 0.1),
    swell: seg(t, signs + 1.3, signs + 2.6, ease.io),
  };
  stage(c, f, { glow: 0.3, bloom: 0.22 }, () => globe(c, g));
}

export const T48 = plan('4.8', { lead: 0.8, gap: [0.9, 1.3], tail: 4.4 });
/** The quiet mountain: where it stands, and how large. */
const QUIET = { x: 800, y: 500, s: 0.66 };
/** The watcher, at its foot. */
const WATCH: Pt = [QUIET.x - MT.w * QUIET.s - 70, QUIET.y - 9];
const LEAVING = (() => {
  const rand = prng(88);
  return Array.from({ length: 46 }, () => ({ side: rand() < 0.5 ? -1 : 1, from: 60 + rand() * 210, far: 330 + rand() * 330, at: rand() * 3.6, dy: rand() * 12, takes: 3.2 + rand() * 1.6 }));
})();

export function paint48(c: Ctx, f: Frame) {
  const { t } = f;
  const g: GlobeNow = { ...BALL, lon: lonAt(T47.seconds + t), clock: f.film, shake: 1, swell: 1, first: 0 };
  // one of the lights comes forward, and grows into a mountain
  const comes = seg(t, 0.3, 2.9, ease.io);
  const [lx, ly] = onGlobe(g, ...LIGHTS[0]);
  const drawn = seg(t, 2.1, 4.2, ease.io);
  const there = seg(t, 3.2, 4.8, ease.io);
  const watching = seg(t, T48.cues[0] + 2.6, T48.cues[0] + 3.8, ease.io);
  const leaving = t - (T48.cues[1] + 0.3);
  stage(c, f, { glow: 0.3 + 0.15 * there, bloom: 0.22 }, () => {
    letGo(c, seg(t, 0.2, 2.2, ease.io), () => globe(c, g));
    ground(c, QUIET.x, QUIET.y, 860, there);
    c.save();
    c.translate(QUIET.x, QUIET.y);
    // the signs it gives: it shakes
    tremor(c, f.film, 0.7 * there * (1 - seg(leaving, 5, 8)), 560);
    c.scale(QUIET.s, QUIET.s);
    mountain(c, { a: there, snow: 0, bulge: 0.35 * there, px: QUIET.s, film: f.film });
    if (there < 1) lightLine(c, COLDLINE, outline(0.35), drawn, 1 - there);
    c.restore();
    // the light itself, on its way from the globe to the mountain's heart
    // (it stays, small and warm, in the mountain's heart)
    const s = lerp(0.42, 1.5, comes) * (1 - 0.3 * there);
    const breath = 0.9 + 0.1 * Math.sin(f.film * 1.3);
    bead(c, V, lerp(lx, QUIET.x + 26, comes), lerp(ly, QUIET.y - 78, comes), s, breath);
    label(c, f, labelOf('4.8'), QUIET.x, QUIET.y - MT.h * QUIET.s - 64, seg(t, T48.cues[0] + 3.0, T48.cues[0] + 4.2, ease.io));
    // more than 60,000 people got out: small lights leaving along the ground, both ways
    if (leaving > 0) {
      for (const p of LEAVING) {
        const u = clamp((leaving - p.at) / p.takes);
        if (u <= 0 || u >= 1) continue;
        const x = QUIET.x + p.side * (MT.w * QUIET.s * 0.5 + p.from + p.far * ease.sine(u));
        glow(c, x, QUIET.y + 8 + p.dy, 15, COLD.pale, 0.8 * Math.sin(Math.PI * u) ** 0.7);
        glow(c, x, QUIET.y + 8 + p.dy, 4.5, '#FFFFFF', Math.sin(Math.PI * u) ** 0.7);
      }
    }
    // someone is watching: one small steady light at its foot
    const steady = 0.9 + 0.1 * Math.sin(f.film * 1.4);
    spark(c, COLDLINE, WATCH[0], WATCH[1], 0.42 + 0.1 * seg(t, T48.cues[2], T48.cues[2] + 1.2, ease.io), watching * steady);
  });
}
