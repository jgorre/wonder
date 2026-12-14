/**
 * Chapter 5: the railroad. The herd reaches Abilene; pens, a chute and rail cars; the $2 steer
 * becomes $40; the riders' pay and the way home; the end of the trails, and the herd one last time.
 * Animatic: placeholder side views (the town, the pens, the train) and the map of Chapter 1.
 */
import { clamp, ease, lerp, mixHex, prng, rgba, seg, W, type Ctx } from '../../../src/engine/draw';
import { glow, haze, tag } from '../../../src/engine/house';
import type { Scene } from '../../../src/engine/types';
import { horseman, longhorn } from '../figures';
import { drawHerd, label, MAIN_HEAD, mainView, makeHerd } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { baseMap, cities, KANSAS, lineTo, OTHER_TRAILS, RAILHEAD, SOUTH_TRACKS, TEXAS, TRACK, TRAIL } from '../map';
import { overhead } from './common';
import { AH } from './ch2';

const AM = air(2, [900, 200], 900);
const AT = air(8, [1250, 330], 1000);
const ANT = air(12, [1000, 300], 800);
const AF = air(14, [1100, 240], 900);
/** A small herd of today. */
const FEW = makeHerd(46, 9);

const T51 = timesOf('5.1', { 0: 5.4 }, 0.4, 2.0);
const T52 = timesOf('5.2', { 0: 1.0, 1: 3.6 });
const T53 = timesOf('5.3', { 0: 3.6, 1: 4.2 });
const T54 = timesOf('5.4', { 0: 2.4, 1: 1.6, 2: 2.0, 3: 2.0, 4: 2.2, 5: 2.0 }, 0.4, 2.0);
const T55 = timesOf('5.5', { 1: 1.0 }, 0.6, 2.4);

// ---------------------------------------------------------------- side-on pieces

/** Evening sky and land, the horizon at `h`. `dawn` warms the sky from below instead. */
function land(c: Ctx, h: number, dark = 0) {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, rgba(C.dusk, 0));
  sky.addColorStop(0.6, rgba(C.rose, 0.16 * (1 - dark)));
  sky.addColorStop(1, rgba(C.amber, 0.4 * (1 - dark) + 0.06));
  c.fillStyle = sky;
  c.fillRect(0, 0, W, h);
  const g = c.createLinearGradient(0, h, 0, 640);
  g.addColorStop(0, mixHex(C.ground, C.amber, 0.2 * (1 - dark)));
  g.addColorStop(1, '#0B0612');
  c.fillStyle = g;
  c.fillRect(0, h, W, 900 - h);
}

/** A small cow town: false-front buildings along a street, windows lit. */
const BUILDINGS = (() => {
  const r = prng(31);
  let x = 0;
  return Array.from({ length: 11 }, () => {
    const w = 0.7 + r() * 0.6;
    const b = { x, w, h: 0.6 + r() * 0.8, win: r() };
    x += w + 0.12 + r() * 0.2;
    return b;
  });
})();
function town(c: Ctx, x: number, y: number, s: number, lit: number, fill = '#170C18') {
  for (const b of BUILDINGS) {
    const bx = x + b.x * s;
    const bw = b.w * s;
    const bh = b.h * s;
    c.fillStyle = fill;
    c.fillRect(bx, y - bh, bw, bh);
    // the false front
    c.fillRect(bx + bw * 0.1, y - bh - s * 0.18, bw * 0.8, s * 0.2);
    if (lit > 0) {
      const wy = y - bh * 0.55;
      for (const k of [0.25, 0.62]) {
        glow(c, bx + bw * k + s * 0.06, wy, s * 0.5, C.sun, 0.18 * lit);
        c.fillStyle = rgba(C.sun, (0.5 + 0.5 * b.win) * lit);
        c.fillRect(bx + bw * k, wy - s * 0.08, s * 0.12, s * 0.16);
      }
    }
  }
}
const TOWN_W = BUILDINGS[BUILDINGS.length - 1].x + BUILDINGS[BUILDINGS.length - 1].w;

/** Fence rails: a pen, side on. */
function fence(c: Ctx, x0: number, x1: number, y: number, h: number, color = C.dim, a = 0.7) {
  c.save();
  c.strokeStyle = rgba(color, a);
  c.lineWidth = Math.max(1, h / 14);
  for (const k of [0.35, 0.7, 1]) {
    c.beginPath();
    c.moveTo(x0, y - h * k);
    c.lineTo(x1, y - h * k);
    c.stroke();
  }
  for (let x = x0; x <= x1 + 0.1; x += Math.max(8, h * 1.4)) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y - h * 1.08);
    c.stroke();
  }
  c.restore();
}

/** Track, side on, from x0 to x1 at y. */
function rails(c: Ctx, x0: number, x1: number, y: number, s = 1) {
  c.strokeStyle = rgba(C.rider, 0.55);
  c.lineWidth = 1.5 * s;
  c.beginPath();
  c.moveTo(x0, y);
  c.lineTo(x1, y);
  c.stroke();
}

/** A slatted stock car, side on: its floor at y, `x` its left end. `steer` shows one longhorn inside. */
function stockCar(c: Ctx, x: number, y: number, s: number, steer = false) {
  const w = 150 * s;
  const h = 64 * s;
  if (steer) longhorn(c, x + w * 0.5 - 18 * s, y, 1.1 * s, '#4A2E3C', C.sun, 0.4, 0);
  c.fillStyle = '#4A2E3A';
  for (let k = 0; k < 7; k++) {
    if (k % 2) continue;
    c.fillRect(x, y - h + (k * h) / 7, w, h / 7);
  }
  c.fillRect(x, y - h, 5 * s, h);
  c.fillRect(x + w - 5 * s, y - h, 5 * s, h);
  c.fillRect(x + w * 0.48, y - h, 5 * s, h);
  c.fillStyle = '#2A1820';
  c.fillRect(x - 4 * s, y - h - 6 * s, w + 8 * s, 7 * s);
  c.fillStyle = rgba(C.sun, 0.5);
  c.fillRect(x - 4 * s, y - h - 6 * s, w + 8 * s, 1.5 * s);
  c.fillStyle = '#2A1820';
  c.fillRect(x, y, w, 6 * s);
  for (const wx of [0.16, 0.3, 0.7, 0.84]) {
    c.beginPath();
    c.arc(x + w * wx, y + 12 * s, 7 * s, 0, Math.PI * 2);
    c.fill();
  }
}

/** The engine, side on, facing right: boiler, cab, stack, a glow at the front. */
function engine(c: Ctx, x: number, y: number, s: number) {
  c.fillStyle = '#1A0E16';
  c.fillRect(x, y - 70 * s, 46 * s, 70 * s);
  c.beginPath();
  c.roundRect(x + 40 * s, y - 50 * s, 100 * s, 44 * s, 18 * s);
  c.fill();
  c.fillRect(x + 110 * s, y - 80 * s, 14 * s, 34 * s);
  c.fillRect(x + 104 * s, y - 86 * s, 26 * s, 8 * s);
  for (const wx of [20, 70, 110]) {
    c.beginPath();
    c.arc(x + wx * s, y + 4 * s, 13 * s, 0, Math.PI * 2);
    c.fill();
  }
  glow(c, x + 144 * s, y - 34 * s, 40 * s, C.sun, 0.7);
}

/** The train: engine at the front (east, to the right), `n` stock cars behind it. */
function train(c: Ctx, x: number, y: number, s: number, n: number) {
  for (let i = 0; i < n; i++) stockCar(c, x + i * 160 * s, y, s);
  engine(c, x + n * 160 * s, y, s);
}

// ---------------------------------------------------------------- the cattle at the pens

const GRAZE = (() => {
  const r = prng(44);
  return Array.from({ length: 12 }, (_, i) => ({ x: 70 + r() * 320, y: 508 + r() * 26, s: 0.55 + r() * 0.12, ph: r() * 6.28, i }));
})();
/** The way in: from the grass, through the pen, up the chute, into the car. */
const WAY: [number, number][] = [[430, 520], [610, 520], [720, 520], [810, 468], [870, 468]];
function along(pts: [number, number][], u: number): [number, number] {
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const d = clamp(u) * lens[lens.length - 1];
  for (let i = 1; i < pts.length; i++) {
    if (d <= lens[i]) {
      const k = (d - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
      return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)];
    }
  }
  return pts[pts.length - 1];
}

/** Chapter 5: The railroad */
export const ch5: Record<string, Scene> = {
  // The dotted path completes. The herd crests a rise; below, a small town, pens, and the end of the track.
  '5.1': (ctx) =>
    shot(
      ctx,
      T51,
      (c, f) =>
        framed(c, f, AT, 0.3, () => {
          const t = f.t;
          const mapA = 1 - seg(t, T51.at[0] + 2.0, T51.at[0] + 2.8, ease.io);
          if (mapA > 0) {
            c.save();
            c.globalAlpha *= mapA;
            baseMap(c, 1);
            cities(c, 1, f.life);
            lineTo(c, [...TRACK].reverse(), 1, C.rider, 0.85, 2, 'ties');
            glow(c, RAILHEAD[0], RAILHEAD[1], 40, C.sun, 0.6);
            const done = lerp(0.55, 1, seg(t, T51.at[0] + 0.2, T51.at[0] + 1.8, ease.io));
            const end = lineTo(c, TRAIL, done, C.sun, 0.95, 3, 'dash');
            if (end) glow(c, end[0], end[1], 30, C.hot, 0.8);
            tag(c, 'Abilene', RAILHEAD[0] - 14, RAILHEAD[1] - 16, C.ink, seg(t, T51.at[0] + 1.6, T51.at[0] + 2.0), 'right', 15);
            c.restore();
          }
          const side = seg(t, T51.at[0] + 2.0, T51.at[0] + 2.8, ease.io);
          if (side <= 0) return;
          c.save();
          c.globalAlpha *= side;
          const H = 430;
          land(c, H);
          glow(c, 1300, H - 30, 420, C.amber, 0.35);
          glow(c, 1300, H - 30, 90, C.sun, 0.7);
          // the town below, its pens and the end of the track
          town(c, 1060, H + 4, 26, 0.6);
          fence(c, 930, 1050, H + 8, 12, C.dim, 0.9);
          rails(c, 900, W, H + 12);
          c.fillStyle = '#1A0E16';
          c.fillRect(896, H + 4, 6, 9);
          label(c, 'Abilene', 1060 + (TOWN_W * 26) / 2, H - 52, seg(t, T51.at[0] + 3.0, T51.at[0] + 3.8), C.ink, 15);
          // the herd crests the rise: each animal on the rise's curve, coming up from behind it
          const crest = seg(t, T51.at[0] + 2.4, T51.at[0] + 5.0, ease.out);
          const walk = f.life * 2.2;
          const hill = (u: number): [number, number] => [2 * (1 - u) * u * 380 + u * u * 900, (1 - u) ** 2 * 520 + 2 * (1 - u) * u * 410 + u * u * 640];
          for (let i = 0; i < 9; i++) {
            const [bx, by] = hill(0.04 + i * 0.062 + 0.06 * crest);
            longhorn(c, bx, by + 6 + 46 * (1 - crest) + (i % 3) * 3, 0.85, '#160B16', C.sun, 0.5, walk + i);
          }
          // the rise, in front of them
          c.fillStyle = '#0D0710';
          c.beginPath();
          c.moveTo(0, 640);
          c.lineTo(0, 520);
          c.quadraticCurveTo(380, 410, 900, 640);
          c.fill();
          haze(c, 420, 470, 420, 60, C.dust, 0.18 * crest);
          c.restore();
        }),
      { cut: true },
    ),

  // Cattle file through pens and up a chute into a line of rail cars. The train pulls away east.
  '5.2': (ctx) =>
    shot(
      ctx,
      T52,
      (c, f) =>
        framed(c, f, AT, 0.3, () => {
          const t = f.t;
          land(c, 400);
          town(c, 20, 402, 18, 0.4, '#1E1220');
          // the grass outside town
          haze(c, 240, 530, 260, 40, C.green, 0.18);
          const load = seg(t, T52.at[1] + 0.3, T52.at[1] + 5.0, ease.linear);
          const away = seg(t, T52.at[1] + 5.0, T52.at[1] + 7.6, ease.in);
          // the train, its first car at the chute
          rails(c, 760, W + 400, 536);
          train(c, 820 + 900 * away, 520, 0.85, 4);
          // the pen and the chute
          fence(c, 430, 700, 522, 26);
          c.strokeStyle = rgba(C.dim, 0.8);
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(712, 522);
          c.lineTo(812, 470);
          c.stroke();
          for (const g of GRAZE) {
            const u = clamp(load * 2.2 - g.i * 0.085);
            if (u >= 1) continue;
            const [wx, wy] = along([[g.x, g.y], ...WAY], u);
            const graze = u > 0 ? 0 : 1;
            longhorn(c, wx, wy, g.s * 1.3, '#3A2430', C.sun, 0.5, f.life * (u > 0 ? 3 : 0.6) + g.ph, mixHex(C.horn, C.sun, 0.2 * graze));
          }
          fence(c, 430, 700, 524, 26, C.dim, 0.35);
        }),
      { cut: true },
    ),

  // Riders walk into the lit town. Later, a few ride south at dawn.
  '5.3': (ctx) =>
    shot(
      ctx,
      T53,
      (c, f) =>
        framed(c, f, ANT, 0.25, () => {
          const t = f.t;
          const dawn = seg(t, T53.at[1] + 0.2, T53.at[1] + 1.4, ease.io);
          if (dawn < 1) {
            c.save();
            c.globalAlpha *= 1 - dawn;
            land(c, 470, 0.85);
            town(c, 820, 500, 62, 1);
            const walk = seg(t, T53.at[0] + 0.2, T53.at[0] + 3.6, ease.io);
            for (let i = 0; i < 4; i++) horseman(c, lerp(80, 900, walk) - i * 90, 560 + (i % 2) * 10, 0.9, '#100810', C.sun, f.life * 2 * (walk > 0 && walk < 1 ? 1 : 0.2) + i);
            c.restore();
          }
          if (dawn > 0) {
            c.save();
            c.globalAlpha *= dawn;
            land(c, 470);
            glow(c, 200, 470, 520, C.amber, 0.4);
            glow(c, 200, 470, 120, C.sun, 0.8);
            town(c, 1180, 470, 30, 0.15, '#1A0E18');
            const ride = seg(t, T53.at[1] + 0.8, T53.at[1] + 4.2, ease.io);
            for (let i = 0; i < 3; i++) {
              c.save();
              c.translate(lerp(1060, 520, ride) + i * 70, 520 + i * 6);
              c.scale(-1, 1);
              horseman(c, 0, 0, 0.7, '#100810', C.sun, f.life * 2.4 + i);
              c.restore();
            }
            c.restore();
          }
        }),
      { cut: true },
    ),

  // The trail lines on the map fade one by one as fences and track spread. Then, one last time, the
  // overhead herd from Chapter 2: the long line moving, the leaders lit. Hold.
  '5.4': (ctx) =>
    shot(
      ctx,
      T54,
      (c, f) => {
        const t = f.t;
        const herdA = seg(t, T54.at[5] + 0.3, T54.at[5] + 1.6, ease.io);
        if (herdA < 1)
          framed(c, f, AM, 0.25, () => {
            c.save();
            c.globalAlpha *= 1 - herdA;
            baseMap(c, 1);
            cities(c, 1, f.life);
            lineTo(c, [...TRACK].reverse(), 1, C.rider, 0.85, 2, 'ties');
            const trails = [TRAIL, ...OTHER_TRAILS];
            trails.forEach((tr, i) => {
              const fade = 1 - seg(t, T54.at[4] + 0.3 + i * 0.7, T54.at[4] + 1.0 + i * 0.7, ease.io);
              const draw = i === 0 ? 1 : seg(t, T54.at[0] + 0.3 + i * 0.5, T54.at[0] + 1.8 + i * 0.5, ease.io);
              lineTo(c, tr, draw, C.sun, 0.95 * fade, 3, 'dash');
            });
            // the states shut out Texas cattle; barbed wire; track deep into Texas
            const shut = seg(t, T54.at[1] + 0.3, T54.at[1] + 1.2, ease.out);
            if (shut > 0) {
              c.strokeStyle = rgba(C.rose, 0.9 * shut);
              c.lineWidth = 3;
              c.beginPath();
              KANSAS.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
              c.closePath();
              c.stroke();
            }
            fences(c, seg(t, T54.at[3] + 0.3, T54.at[3] + 1.9, ease.io));
            SOUTH_TRACKS.forEach((tr, i) => lineTo(c, tr, seg(t, T54.at[2] + 0.3 + i * 0.4, T54.at[2] + 1.9 + i * 0.4, ease.io), C.rider, 0.85, 2, 'ties'));
            c.restore();
          });
        if (herdA > 0)
          framed(c, f, AH, 0.3, () => {
            c.save();
            c.globalAlpha *= herdA;
            const lead = seg(t, T54.at[5] + 1.6, T54.at[5] + 2.4, ease.out);
            const edges = seg(t, T54.at[5] + 2.4, T54.at[5] + 3.2, ease.out);
            overhead(c, f, { view: { leaders: 0.3 + 0.7 * lead }, crew: { lit: (r) => (r.role === 'point' ? 0.4 + 0.6 * lead : 0.3 + 0.6 * edges) } });
            c.restore();
          });
      },
      { cut: true },
    ),

  // Present day, soft morning light: a small herd crosses a green field in a loose line. No riders. The leaders glow faintly.
  '5.5': (ctx) =>
    shot(
      ctx,
      T55,
      (c, f) =>
        framed(c, f, AF, 0.2, () => {
          haze(c, 800, 330, 1100, 420, C.green, 0.2);
          haze(c, 1100, 240, 700, 260, '#DCE9B0', 0.1);
          const lead = seg(f.t, T55.at[2], T55.at[2] + 1.0, ease.out);
          drawHerd(c, { ...mainView(f.life), length: 420, width: 26, head: MAIN_HEAD - 520 + f.life * 5, leaders: 0.25 + 0.5 * lead, shadows: 0.5 }, FEW);
        }),
      { cut: true },
    ),
};

/** Barbed wire over Texas: a grid of fence lines, drawn in as `p` grows. */
function fences(c: Ctx, p: number) {
  if (p <= 0) return;
  c.save();
  c.beginPath();
  TEXAS.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.clip();
  c.strokeStyle = rgba(C.horn, 0.45);
  c.lineWidth = 1;
  c.setLineDash([5, 3]);
  const xs = TEXAS.map((q) => q[0]);
  const ys = TEXAS.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let i = 0; i < 16; i++) {
    const k = clamp(p * 1.6 - i / 16);
    if (k <= 0) continue;
    const x = x0 + ((i + 0.5) / 16) * (x1 - x0);
    c.beginPath();
    c.moveTo(x, y0);
    c.lineTo(x, y0 + (y1 - y0) * k);
    c.stroke();
    const y = y0 + ((i + 0.5) / 16) * (y1 - y0);
    c.beginPath();
    c.moveTo(x0, y);
    c.lineTo(x0 + (x1 - x0) * k, y);
    c.stroke();
  }
  c.restore();
}
