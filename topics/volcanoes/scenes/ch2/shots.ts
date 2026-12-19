/**
 * Chapter 2: solid rock. Under the mountain there is no ocean of lava: there is hot, solid
 * rock, held solid by the weight above it; and, under volcanoes like this one, water that
 * helps a little of it melt.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, hexMix, lerp, prng, rgba, seg, type Ctx } from '../../../../src/engine/draw';
import { during, haze, pulse } from '../../../../src/engine/house-kit';
import { COLD, heat, stage, V } from '../../look';
import { drop, melt, riser, strata, wet } from '../earth';
import { label, labelOf, plan } from '../kit';
import { ground, mountain } from '../mountain';
import { AT } from '../ch1/shots';

type Pt = [number, number];

// ---------------------------------------------------------------- 2.1

export const T21 = plan('2.1', { lead: 1.4, gap: [0.7, 0.9], tail: 3.4 });
/** How far the camera sinks. */
const SINK = 392;
/** The imagined ocean: how far under the ground its surface lies, and how deep it is drawn. */
const OCEAN = { top: 236, deep: 210 };

export function paint21(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.3, ease.io);
  const sunk = seg(t, T21.cues[0] + 0.2, T21.cues[0] + 4.4, ease.io);
  // "You might picture a glowing ocean of lava": there it is, for a moment
  const pictured = seg(t, T21.cues[1] + 0.5, T21.cues[1] + 2.1, ease.io);
  // "There isn't one.": it cools, stills and is rock
  const cools = seg(t, T21.cues[2] + 0.1, T21.cues[2] + 2.6, ease.io);
  const hot = pictured * (1 - cools);
  stage(c, f, { glow: 0.35 + 0.5 * hot, bloom: 0.25 }, () => {
    const y0 = AT.y - SINK * sunk;
    ground(c, AT.x + 70, y0, 1000, here);
    c.save();
    c.globalAlpha *= here;
    c.translate(AT.x, y0);
    mountain(c, { xray: 1, heat: 0.85, rise: 1, film: f.film });
    // the way down: the magma's own path, fainter the deeper it goes
    const g = c.createLinearGradient(0, 150, 0, 560);
    g.addColorStop(0, rgba('#D8471A', 0));
    g.addColorStop(0.2, rgba('#D8471A', 0.5 * (1 - 0.7 * pictured)));
    g.addColorStop(1, rgba('#D8471A', 0));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-9, 150);
    c.bezierCurveTo(-10, 300, -22, 420, -30, 560);
    c.lineTo(-22, 560);
    c.bezierCurveTo(-12, 420, 8, 300, 9, 150);
    c.closePath();
    c.fill();
    c.restore();

    // the ocean of lava, as pictured
    if (pictured > 0.003) {
      const top = y0 + OCEAN.top;
      const amp = 7 * (1 - cools) ** 1.5;
      const surface = (x: number) => top + amp * (Math.sin(x * 0.011 + f.film * 0.9) + 0.6 * Math.sin(x * 0.023 - f.film * 0.6 + 1));
      const shape = (dy: number) => {
        c.beginPath();
        c.moveTo(-20, top + OCEAN.deep);
        for (let x = -20; x <= 1620; x += 20) c.lineTo(x, surface(x) + dy);
        c.lineTo(1620, top + OCEAN.deep);
        c.closePath();
      };
      c.save();
      // its light on what is around it, gone as it cools
      haze(c, 800, top + 20, 1100, 170, V.halo, 0.3 * hot);
      const v = 0.82 * (1 - cools);
      const fill = c.createLinearGradient(0, top - 8, 0, top + OCEAN.deep);
      fill.addColorStop(0, rgba(hexMix(hexMix(V.body, V.mid, 0.55), heat(v), 1 - cools), 0.92 * pictured));
      fill.addColorStop(0.5, rgba(hexMix(V.body, heat(v * 0.7), 1 - cools), 0.8 * pictured));
      fill.addColorStop(1, rgba(hexMix(V.body, heat(v * 0.4), 1 - cools), 0));
      c.fillStyle = fill;
      shape(0);
      c.fill();
      // the bright skin of a liquid, which a rock does not have
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineWidth = 3;
      c.strokeStyle = rgba(V.pale, 0.85 * hot);
      c.shadowColor = rgba(V.halo, 0.9);
      c.shadowBlur = 16;
      c.beginPath();
      for (let x = -20; x <= 1620; x += 20) {
        if (x === -20) c.moveTo(x, surface(x));
        else c.lineTo(x, surface(x));
      }
      c.stroke();
      c.restore();
      // ...and what a rock has: one clean edge, and its layers
      c.lineWidth = 1.3;
      c.strokeStyle = rgba(V.line, 0.55 * cools * pictured);
      c.beginPath();
      c.moveTo(-20, top);
      c.lineTo(1620, top);
      c.stroke();
      c.restore();
      strata(c, 0, 1600, [top + 52, top + 110, top + 172], seg(cools, 0.5, 1));
    }
  });
}

// ---------------------------------------------------------------- 2.2

export const T22 = plan('2.2', { lead: 0.6, gap: [0.6, 0.7, 0.9], tail: 2.6 });
/** The column: nearly 3,000 kilometres of rock, from the ground down. */
const COL = { x: 800, top: 118, bottom: 612, w: 210 };

/** The column of rock. `drawn` is how far down it has been drawn, `hot` how hot its depths show, `pressed` the weight on it. */
function column(c: Ctx, f: Frame, o: { drawn: number; hot: number; pressed: number; a?: number; firm?: number }) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const { x, top, w } = COL;
  const bottom = lerp(top, COL.bottom, o.drawn);
  if (bottom - top < 2) return;
  c.save();
  c.globalAlpha *= a;
  // the heat it gives off, deep down
  haze(c, x, COL.bottom - 70, w * 1.5, 250, V.halo, 0.3 * o.hot * o.drawn);
  // the rock: the night's blue at the top, hotter the deeper it lies
  const g = c.createLinearGradient(0, COL.top, 0, COL.bottom);
  for (let i = 0; i <= 8; i++) {
    const d = i / 8;
    g.addColorStop(d, hexMix(hexMix(V.mid, V.body, d * 0.7), heat(0.2 + 0.62 * d ** 1.15), o.hot * clamp(d * 1.5) ** 1.1));
  }
  c.fillStyle = g;
  c.fillRect(x - w / 2, top, w, bottom - top);
  // solid: its layers, level and unmoved
  c.save();
  c.beginPath();
  c.rect(x - w / 2, top, w, bottom - top);
  c.clip();
  c.lineWidth = 1;
  for (let i = 1; i < 13; i++) {
    const y = COL.top + ((COL.bottom - COL.top) * i) / 13;
    c.strokeStyle = rgba(hexMix(V.line, V.pale, o.hot * (i / 13)), 0.2);
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.lineTo(x + w / 2, y);
    c.stroke();
  }
  // the weight of all the rock above: bands that come down from the top and crowd together below
  if (o.pressed > 0.003) {
    c.globalCompositeOperation = 'lighter';
    const N = 9;
    for (let k = 0; k < N; k++) {
      const u = (((f.film * 0.085 + k / N) % 1) + 1) % 1;
      const d = 1 - (1 - u) ** 1.9;
      const y = COL.top + (COL.bottom - COL.top) * d;
      const band = 46 * (1 - 0.72 * d);
      const al = o.pressed * Math.sin(Math.PI * u) ** 0.6 * (0.35 + 0.65 * d);
      const bg = c.createLinearGradient(0, y - band, 0, y);
      bg.addColorStop(0, rgba(COLD.pale, 0));
      bg.addColorStop(1, rgba(COLD.pale, 0.3 * al));
      c.fillStyle = bg;
      c.fillRect(x - w / 2, y - band, w, band);
      c.fillStyle = rgba(COLD.snow, 0.75 * al);
      c.fillRect(x - w / 2, y - 1.5, w, 1.5);
    }
  }
  c.restore();
  // it holds its shape: straight, clean edges
  c.strokeStyle = rgba(hexMix(V.line, COLD.snow, 0.5 * (o.firm ?? 0)), 0.7 + 0.3 * (o.firm ?? 0));
  c.lineWidth = 1.4 + 0.8 * (o.firm ?? 0);
  c.beginPath();
  c.moveTo(x - w / 2, top);
  c.lineTo(x - w / 2, bottom);
  c.moveTo(x + w / 2, top);
  c.lineTo(x + w / 2, bottom);
  if (o.drawn >= 1) {
    c.moveTo(x - w / 2, bottom);
    c.lineTo(x + w / 2, bottom);
  }
  c.stroke();
  c.restore();
}

/** The world above the column: the ground and, tiny on it, the mountain. */
function surface(c: Ctx, a: number) {
  ground(c, COL.x, COL.top, 620, a);
  c.save();
  c.globalAlpha *= a;
  c.translate(COL.x, COL.top);
  c.scale(0.2, 0.2);
  mountain(c, { px: 0.2 });
  c.restore();
}

/** Small arrowheads above the column, pointing down: the weight. */
function weights(c: Ctx, f: Frame, a: number) {
  if (a <= 0.003) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const u = (((f.film * 0.4 + k / 3) % 1) + 1) % 1;
      const x = COL.x + side * (COL.w / 2 + 34);
      const y = COL.top + 60 + 300 * (k / 3) + 34 * u;
      c.strokeStyle = rgba(COLD.pale, 0.7 * a * Math.sin(Math.PI * u));
      c.beginPath();
      c.moveTo(x - 9, y - 8);
      c.lineTo(x, y);
      c.lineTo(x + 9, y - 8);
      c.stroke();
    }
  }
  c.restore();
}

export function paint22(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.0, ease.io);
  // "Below us lie nearly 3,000 kilometres of rock"
  const drawn = seg(t, T22.cues[0] + 0.3, T22.cues[0] + 3.4, ease.io);
  // "Down there, it's so hot..."
  const hot = seg(t, T22.cues[1] + 0.2, T22.cues[1] + 2.6, ease.io);
  // "But the weight of all the rock above squeezes it..."
  const pressed = seg(t, T22.cues[2] + 0.3, T22.cues[2] + 2.0, ease.io);
  const firm = pulse(t, T22.cues[2] + 2.6, T22.ends[2] + 0.6);
  const named = seg(t, T22.cues[3] + 0.5, T22.cues[3] + 1.5, ease.io);
  stage(c, f, { glow: 0.3 + 0.35 * hot, bloom: 0.25 }, () => {
    surface(c, here);
    column(c, f, { drawn, hot, pressed, a: here, firm });
    weights(c, f, pressed);
    // how deep: the script's own figure, beside it
    const measured = seg(t, T22.cues[0] + 2.2, T22.cues[0] + 3.4, ease.io) * (1 - seg(t, T22.cues[1] - 0.2, T22.cues[1] + 0.8, ease.io));
    if (measured > 0.003) {
      const x = COL.x - COL.w / 2 - 78;
      c.save();
      c.strokeStyle = rgba(V.dim, 0.5 * measured);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x + 8, COL.top);
      c.lineTo(x, COL.top);
      c.lineTo(x, COL.bottom);
      c.lineTo(x + 8, COL.bottom);
      c.stroke();
      c.restore();
      label(c, f, 'nearly 3,000 km', x - 18, (COL.top + COL.bottom) / 2, measured, 'right');
    }
    label(c, f, labelOf('2.2'), COL.x + COL.w / 2 + 78, COL.top + 250, named, 'left', COLD.pale, 17);
  });
}

// ---------------------------------------------------------------- 2.3

export const T23 = plan('2.3', { lead: 0.5, gap: [0.6, 0.9], tail: 3.4 });

export function paint23(c: Ctx, f: Frame) {
  const { t } = f;
  // the hot, squeezed rock is left behind as the question is asked
  const gone = seg(t, T23.cues[1] + 0.3, T23.cues[1] + 2.4, ease.io);
  // "It gets wet."
  const wetAt = T23.cues[2] - 0.5;
  const there = seg(t, wetAt, wetAt + 1.1, ease.out);
  stage(c, f, { glow: lerp(0.65, 0.25, gone) + 0.2 * there, bloom: 0.25 }, () => {
    surface(c, 1 - gone);
    column(c, f, { drawn: 1, hot: 1, pressed: 1 - seg(t, 0.2, 1.6), a: 1 - gone });
    weights(c, f, 1 - seg(t, 0.2, 1.6));
    label(c, f, labelOf('2.2'), COL.x + COL.w / 2 + 78, COL.top + 250, 1 - seg(t, 0.2, 1.2, ease.io), 'left', COLD.pale, 17);
    // one drop of water, hanging in the dark
    const hang = Math.sin(f.film * 0.9) * 5;
    drop(c, 800, lerp(250, 330, there) + hang, 46 * lerp(0.5, 1, there), there);
  });
}

// ---------------------------------------------------------------- 2.4 and 2.5: the section

/** The section through the coast: sea on the left, land on the right, the sea floor going down under the land. */
const SEA = { level: 232, floor: 318 };
const LAND = { level: 214 };
/** The sea floor's band: its middle line, as points evenly spaced along its way. */
const BAND = 54;
const SLAB: Pt[] = (() => {
  const raw: Pt[] = [];
  // level under the sea, a bend at the coast, then straight down under the land
  for (let x = -80; x < 380; x += 10) raw.push([x, SEA.floor + BAND / 2]);
  const R = 330;
  const turn = 0.6;
  for (let a = 0; a < turn; a += 0.02) raw.push([380 + R * Math.sin(a), SEA.floor + BAND / 2 + R * (1 - Math.cos(a))]);
  const [bx, by] = [380 + R * Math.sin(turn), SEA.floor + BAND / 2 + R * (1 - Math.cos(turn))];
  for (let d = 0; d < 1040; d += 10) raw.push([bx + d * Math.cos(turn), by + d * Math.sin(turn)]);
  // (evenly, by length)
  const out: Pt[] = [raw[0]];
  let carry = 0;
  for (let i = 1; i < raw.length; i++) {
    let [px, py] = raw[i - 1];
    const [qx, qy] = raw[i];
    let d = Math.hypot(qx - px, qy - py);
    while (carry + d >= 8) {
      const k = (8 - carry) / d;
      px += (qx - px) * k;
      py += (qy - py) * k;
      out.push([px, py]);
      d = Math.hypot(qx - px, qy - py);
      carry = 0;
    }
    carry += d;
  }
  return out;
})();
const STEP = 8;
const slabAt = (s: number): { p: Pt; n: Pt } => {
  const k = clamp(s / STEP, 0, SLAB.length - 1.001);
  const i = Math.floor(k);
  const w = k - i;
  const a = SLAB[i];
  const b = SLAB[i + 1];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { p: [lerp(a[0], b[0], w), lerp(a[1], b[1], w)], n: [(b[1] - a[1]) / len, -(b[0] - a[0]) / len] };
};
const SLAB_LEN = (SLAB.length - 1) * STEP;
/** Where the water leaves the sea floor, along its way; and where the mountain stands. */
const SEEP = { from: 800, to: 1010 };
const PEAK = { x: 1010, y: LAND.level, s: 0.3 };
/** The warm patches in the rock above: where the water arrives. */
const PATCHES: { at: Pt; r: number; from: number }[] = [
  { at: [905, 452], r: 17, from: 0 },
  { at: [968, 478], r: 21, from: 0.25 },
  { at: [1022, 440], r: 15, from: 0.5 },
  { at: [1068, 500], r: 19, from: 0.15 },
  { at: [1112, 466], r: 14, from: 0.6 },
];
/** Where the melted rock gathers: a few kilometres under the mountain. */
const CHAMBER = { x: 1004, y: 300, rx: 72, ry: 31 };

/** The land's rock, the sea and the sea floor going under. `slid` is how far the sea floor has moved, in stage units. */
function section(c: Ctx, f: Frame, o: { a: number; slid: number; water: number; px?: number; tags?: number }) {
  const px = o.px ?? 1;
  if (o.a <= 0.003) return;
  c.save();
  c.globalAlpha *= o.a;
  const edge = (off: number) => {
    const pts: Pt[] = [];
    for (let s = 0; s <= SLAB_LEN; s += STEP * 2) {
      const { p, n } = slabAt(s);
      pts.push([p[0] + n[0] * off, p[1] + n[1] * off]);
    }
    return pts;
  };
  const upper = edge(BAND / 2);
  const lower = edge(-BAND / 2);

  // the sea: the faintest blue, and its level
  const sea = c.createLinearGradient(0, SEA.level, 0, SEA.floor);
  sea.addColorStop(0, rgba(COLD.deep, 0.2));
  sea.addColorStop(1, rgba(COLD.deep, 0.07));
  c.fillStyle = sea;
  c.beginPath();
  c.moveTo(-80, SEA.level);
  c.lineTo(486, SEA.level);
  c.lineTo(430, SEA.floor + 6);
  c.lineTo(-80, SEA.floor);
  c.closePath();
  c.fill();
  c.strokeStyle = rgba(COLD.water, 0.55);
  c.lineWidth = 1.3 / px;
  c.beginPath();
  c.moveTo(-80, SEA.level);
  c.lineTo(486, SEA.level);
  c.stroke();

  // the land: rock, from its coast to the edge of the frame, resting on the sea floor that goes under it
  const land = c.createLinearGradient(0, LAND.level, 0, 640);
  land.addColorStop(0, rgba(hexMix(V.body, V.mid, 0.7), 0.95));
  land.addColorStop(0.35, rgba(V.body, 0.9));
  land.addColorStop(1, rgba(hexMix(V.bg1, V.body, 0.6), 0.75));
  c.fillStyle = land;
  c.beginPath();
  c.moveTo(1700, LAND.level);
  c.lineTo(560, LAND.level);
  c.bezierCurveTo(520, LAND.level, 500, SEA.level + 30, 440, SEA.floor + 8);
  for (const [x, y] of upper) if (x > 430) c.lineTo(x, y);
  c.lineTo(1700, 1100);
  c.closePath();
  c.fill();
  c.strokeStyle = rgba(V.line, 0.7);
  c.lineWidth = 1.4 / px;
  c.beginPath();
  c.moveTo(1700, LAND.level);
  c.lineTo(560, LAND.level);
  c.bezierCurveTo(520, LAND.level, 500, SEA.level + 30, 440, SEA.floor + 8);
  c.stroke();

  // the sea floor: one dark band
  c.beginPath();
  upper.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  for (let i = lower.length - 1; i >= 0; i--) c.lineTo(lower[i][0], lower[i][1]);
  c.closePath();
  c.fillStyle = rgba(hexMix(V.bg0, V.body, 0.35), 0.98);
  c.fill();
  c.strokeStyle = rgba(V.line, 0.62);
  c.lineWidth = 1.3 / px;
  c.beginPath();
  upper.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  c.strokeStyle = rgba(V.line, 0.3);
  c.beginPath();
  lower.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  // it moves: marks across it, carried along
  c.save();
  c.strokeStyle = rgba(V.line, 0.22);
  c.lineWidth = 1 / px;
  const GAP = 44;
  for (let s = ((o.slid % GAP) + GAP) % GAP; s < SLAB_LEN; s += GAP) {
    const { p, n } = slabAt(s);
    c.beginPath();
    c.moveTo(p[0] + n[0] * (BAND / 2 - 5), p[1] + n[1] * (BAND / 2 - 5));
    c.lineTo(p[0] - n[0] * (BAND / 2 - 5), p[1] - n[1] * (BAND / 2 - 5));
    c.stroke();
  }
  c.restore();
  // the water locked inside it: blue points, carried down, fewer once it has seeped out
  if (o.water > 0.003) {
    const EVERY = 66;
    const rand = prng(7);
    const offs = Array.from({ length: 40 }, () => (rand() - 0.5) * (BAND - 22));
    const first = Math.floor(-o.slid / EVERY) - 1;
    for (let k = first; k < first + 40; k++) {
      const s = k * EVERY + o.slid;
      if (s < 0 || s > SLAB_LEN) continue;
      const { p, n } = slabAt(s);
      const off = offs[((k % 40) + 40) % 40];
      const kept = 1 - 0.85 * seg(s, SEEP.from - 40, SEEP.to + 60);
      wet(c, p[0] + n[0] * off, p[1] + n[1] * off, 3.2 / Math.sqrt(px), o.water * kept * seg(s, 0, 80) * (1 - seg(s, SLAB_LEN - 120, SLAB_LEN)));
    }
  }
  // the mountain, small, on the land above
  c.save();
  c.translate(PEAK.x, PEAK.y);
  c.scale(PEAK.s, PEAK.s);
  mountain(c, { px: PEAK.s * px });
  c.restore();
  c.restore();
  if (o.tags) {
    label(c, f, 'sea floor', 150, SEA.floor + BAND + 34, o.tags * o.a, 'center');
    label(c, f, 'land', 1330, LAND.level - 26, o.tags * o.a, 'center');
  }
}

export const T24 = plan('2.4', { lead: 0.8, gap: [0.7, 0.9], tail: 2.8 });
/** How fast the sea floor is drawn sliding: slow, and never stopping. */
const SLIDES = 30;
const SEEPS = T24.cues[1] + 0.4;
const MELTS = T24.cues[2] + 1.6;

/** The water that has left the sea floor: points drifting up to the patches. `since` is seconds since the first left. */
function seeping(c: Ctx, since: number, a: number, px = 1) {
  if (since <= 0 || a <= 0.003) return;
  const rand = prng(31);
  for (let k = 0; k < 16; k++) {
    const patch = PATCHES[k % PATCHES.length];
    const s0 = lerp(SEEP.from, SEEP.to, (patch.at[0] - 880) / 260) + (rand() - 0.5) * 50;
    const { p, n } = slabAt(s0);
    const from: Pt = [p[0] + n[0] * (BAND / 2 - 4), p[1] + n[1] * (BAND / 2 - 4)];
    const every = 3.6 + rand() * 1.6;
    const phase = rand();
    const life = since / every - phase;
    if (life < 0) continue;
    const u = life % 1;
    const e = ease.io(u);
    const x = lerp(from[0], patch.at[0] + (rand() - 0.5) * 12, e) + Math.sin(u * 7 + k) * 5;
    const y = lerp(from[1], patch.at[1] + 6, e);
    wet(c, x, y, 3 / Math.sqrt(px), a * Math.sin(Math.PI * u) ** 0.5);
  }
}

/** The warm patches. `warm` 0..1 is how far each has warmed; `v` how hot they are. */
function patches(c: Ctx, f: Frame, warm: (from: number) => number, v: number, a = 1) {
  PATCHES.forEach((q, i) => {
    const w = warm(q.from);
    melt(c, q.at[0], q.at[1], q.r * (0.5 + 0.5 * w), q.r * 0.8 * (0.5 + 0.5 * w), v, a * w, f.film, 0.08, i * 1.7);
  });
}

export function paint24(c: Ctx, f: Frame) {
  const { t } = f;
  const here = seg(t, 0.1, 1.3, ease.io);
  const since = t - SEEPS;
  const melts = seg(t, MELTS, MELTS + 2.6, ease.io);
  stage(c, f, { glow: 0.3 + 0.25 * melts, bloom: 0.25 }, () => {
    section(c, f, { a: here, slid: t * SLIDES, water: seg(t, T24.cues[0] + 2.6, T24.cues[0] + 4.2, ease.io), tags: during(t, T24.cues[0] + 0.6, T24.cues[1] - 0.2, 0.9) });
    // the water seeps out, upward, into the hot rock
    seeping(c, since, here);
    // ...and where it arrives, the rock begins to melt
    patches(c, f, (from) => seg(since, 2.2 + from * 3, 4.6 + from * 3, ease.io), 0.12 + 0.6 * melts, here);
  });
}

// ---------------------------------------------------------------- 2.5

export const T25 = plan('2.5', { lead: 0.6, gap: [0.7, 0.9, 0.7], tail: 3.0 });
/** The camera leans in to the rock under the mountain. */
const CAM = { x: 1004, y: 330, s: 1.62, to: [800, 372] as Pt };
/** The patches join into three blobs, which rise one after another. */
const JOIN = T25.cues[0] + 0.3;
const BLOBS: { from: Pt; r: number; leaves: number; takes: number; sway: number }[] = [
  { from: [940, 466], r: 15, leaves: 2.3, takes: 5.2, sway: 14 },
  { from: [1040, 474], r: 17, leaves: 3.5, takes: 5.6, sway: -12 },
  { from: [1092, 478], r: 13, leaves: 5.0, takes: 5.4, sway: 10 },
];
/** Which blob each patch joins. */
const JOINS = [0, 0, 1, 1, 2];

export function paint25(c: Ctx, f: Frame) {
  const { t } = f;
  const inn = seg(t, 0.4, 5.6, ease.io);
  const s = lerp(1, CAM.s, inn);
  const since = t - JOIN;
  // how full the chamber is: each blob that arrives adds its share
  const arrived = BLOBS.map((b) => seg(since, b.leaves + b.takes * 0.86, b.leaves + b.takes + 0.9, ease.io));
  const full = (arrived[0] + arrived[1] + arrived[2]) / 3;
  stage(c, f, { glow: 0.5 + 0.2 * full, bloom: 0.25 }, () => {
    c.save();
    // (the point under the mountain comes to the middle as the picture grows)
    c.translate(lerp(800, CAM.to[0], inn), lerp(360, CAM.to[1], inn));
    c.scale(s, s);
    c.translate(-lerp(800, CAM.x, inn), -lerp(360, CAM.y, inn));
    section(c, f, { a: 1, slid: (T24.seconds + t) * SLIDES, water: 1, px: s });
    seeping(c, T24.seconds - SEEPS + t, 1 - seg(t, 0.5, 3), s);
    // the patches join...
    PATCHES.forEach((q, i) => {
      const b = BLOBS[JOINS[i]];
      const u = seg(since, 0.2, b.leaves, ease.io);
      const a = 1 - seg(since, b.leaves - 0.5, b.leaves + 0.2);
      melt(c, lerp(q.at[0], b.from[0], u), lerp(q.at[1], b.from[1], u), q.r, q.r * 0.8, 0.72, a, f.film, 0.08, i * 1.7);
    });
    // ...and rise, as a drop of oil does in water
    BLOBS.forEach((b, i) => {
      const u = seg(since, b.leaves, b.leaves + b.takes);
      if (u <= 0 || arrived[i] >= 1) return;
      const e = ease.io(u);
      const born = seg(since, b.leaves - 0.6, b.leaves + 0.3, ease.io);
      const x = lerp(b.from[0], CHAMBER.x + (i - 1) * 26, e) + Math.sin(u * Math.PI * 2) * b.sway * (1 - u);
      const y = lerp(b.from[1], CHAMBER.y + 14, e);
      riser(c, x, y, b.r * (1 - 0.3 * arrived[i]), 0.85, born * (1 - arrived[i]), f.film, i * 2.1);
    });
    // ...and gather: one chamber of light, a few kilometres under the mountain
    if (full > 0.003) {
      const breath = 1 + 0.02 * Math.sin(f.film * 1.1);
      const k = (0.35 + 0.65 * full) * breath;
      melt(c, CHAMBER.x, CHAMBER.y, CHAMBER.rx * k, CHAMBER.ry * k, 0.78 + 0.12 * full, seg(full, 0, 0.2), f.film, 0.045, 5);
    }
    c.restore();
  });
}
