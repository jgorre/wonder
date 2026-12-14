import { ease, lerp, seg, type Ctx } from '../../../src/engine/draw';
import { glow, tag } from '../../../src/engine/house';
import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { beast } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { baseMap, CHICAGO, cities, lineTo, RAILHEAD, START, TEXAS_DOTS, TRACK, TRAIL } from '../map';
import { overhead, plain, SUN } from './common';

const A1 = air(1, SUN, 1000);
const AM = air(2, [900, 200], 900);

/** The cattle of Texas, as many as `p` of them. */
function herds(c: Ctx, p: number) {
  const n = Math.round(TEXAS_DOTS.length * p);
  for (let i = 0; i < n; i++) {
    const d = TEXAS_DOTS[i];
    beast(c, d.x, d.y, -1.2 + d.d * 0.6, 0.55, C.beastDim, C.horn);
  }
}

/** The one steer, in south Texas, with its price. */
function steer(c: Ctx, a: number, price: string, swell = 0) {
  if (a <= 0) return;
  const [x, y] = START;
  c.save();
  c.globalAlpha *= a;
  glow(c, x, y, 60 + 30 * swell, C.sun, 0.5 + 0.3 * swell);
  beast(c, x, y, -Math.PI / 2, 2.6, C.hot, '#FFFFFF');
  c.restore();
  tag(c, price, x + 46, y + 8, C.sun, a, 'left', 22 + 18 * swell);
}

const T11 = timesOf('1.1', { 2: 0.6 }, 1.0);
const T12 = timesOf('1.2', { 0: 0.5, 1: 1.4, 2: 1.0 });
const T13 = timesOf('1.3', { 0: 1.6, 2: 0.6 });
const T15 = timesOf('1.5', { 0: 1.4 });
const T16 = timesOf('1.6', { 0: 2.4, 1: 1.2 });
const T17 = timesOf('1.7', { 0: 2.4 }, 0.4, 1.6);

/** The map as 1.3 leaves it: Texas full of cattle, the track from Kansas east to Chicago. */
function gapMap(c: Ctx, life: number) {
  baseMap(c, 1);
  herds(c, 1);
  cities(c, 1, life);
  lineTo(c, [...TRACK].reverse(), 1, C.rider, 0.85, 2, 'ties');
  glow(c, RAILHEAD[0], RAILHEAD[1], 40, C.sun, 0.6);
  tag(c, 'Chicago', CHICAGO[0], CHICAGO[1] - 18, C.dim, 1, 'center', 15);
}

/** The herd at the start of the trail, on the map: a small bright knot of cattle. */
const KNOT = Array.from({ length: 16 }, (_, i) => ({ dx: Math.cos(i * 2.4) * (4 + (i % 5) * 3.2), dy: Math.sin(i * 2.4) * (3 + (i % 4) * 2.4) }));
function knot(c: Ctx, a: number) {
  if (a <= 0) return;
  const [x, y] = START;
  c.save();
  c.globalAlpha *= a;
  glow(c, x, y, 46, C.sun, 0.55);
  for (const k of KNOT) beast(c, x + k.dx, y + k.dy, -1.1, 0.7, C.hot, C.horn);
  c.restore();
}


/** Chapter 1: The gap */
export const ch1: Record<string, Scene> = {
  // A wide plain in low golden light; a dense mass of longhorns; riders at its edges; dust.
  '1.1': (ctx) =>
    shot(ctx, T11, (c, f) => framed(c, f, A1, 0.35, () => plain(c, f, seg(f.t, 0, 1.4, ease.out)))),

  // A simple map: Texas fills with cattle; far to the north, city lights glow.
  '1.2': (ctx) =>
    shot(
      ctx,
      T12,
      (c, f) =>
        framed(c, f, AM, 0.25, () => {
          const m = seg(f.t, 0, 1, ease.out);
          baseMap(c, m);
          tag(c, 'Texas', 690, 420, C.dim, m, 'center', 16);
          herds(c, seg(f.t, T12.at[1], T12.at[1] + 2.2, ease.io));
          cities(c, seg(f.t, T12.at[2], T12.at[2] + 1.2, ease.out), f.life);
        }),
      { cut: true },
    ),

  // The track ends in Kansas. One steer stands in Texas with a small "$2" tag.
  '1.3': (ctx) =>
    shot(ctx, T13, (c, f) =>
      framed(c, f, AM, 0.25, () => {
        baseMap(c, 1);
        tag(c, 'Texas', 690, 420, C.dim, 1, 'center', 16);
        tag(c, 'Kansas', 735, 150, C.dim, seg(f.t, 0.4, 1.2), 'center', 16);
        herds(c, 1);
        cities(c, 1, f.life);
        const track = seg(f.t, T13.at[0] + 0.3, T13.at[0] + 2.0, ease.io);
        lineTo(c, [...TRACK].reverse(), track, C.rider, 0.85, 2, 'ties');
        if (track >= 1) glow(c, RAILHEAD[0], RAILHEAD[1], 40, C.sun, 0.6);
        tag(c, 'Chicago', CHICAGO[0], CHICAGO[1] - 18, C.dim, seg(f.t, T13.at[0] + 0.3, T13.at[0] + 0.9), 'center', 15);
        steer(c, seg(f.t, T13.at[2], T13.at[2] + 0.8, ease.out), '$2');
      }),
    ),

  // Guess-then-reveal: a slider from $1 to $100.
  '1.4': (ctx) => {
    const { shot: s, tl } = ctx;
    if (s.touch?.kind !== 'guess-reveal') return;
    ctx.look('house');
    const { min, max, answer, answerText } = s.touch;
    ctx.paint(
      (c, f) =>
        framed(c, f, AM, 0.25, () => {
          c.save();
          c.globalAlpha = 0.28;
          baseMap(c, 1);
          herds(c, 1);
          cities(c, 1, f.life);
          lineTo(c, [...TRACK].reverse(), 1, C.rider, 0.85, 2, 'ties');
          c.restore();
        }),
      { seconds: 1.4, ambient: true },
    );
    ctx.cue(0, 0.3);
    const handle = guessReveal(ctx, {
      x: 300,
      y: 200,
      w: 1000,
      min,
      max,
      answer,
      answerText,
      format: (n) => `$${Math.round(n)}`,
      strings: { prompt: '' },
      ticks: [
        { value: 1, label: '$1' },
        { value: 10, label: '$10' },
        { value: 100, label: '$100' },
      ],
    });
    tl.from(ctx.overlay.querySelector('.kit-guess'), { autoAlpha: 0, duration: 0.6 }, 0.4);
    ctx.touch({ ...handle, demo: (p) => handle.demo(p) });
  },

  // The $2 tag swells to $40.
  '1.5': (ctx) =>
    shot(
      ctx,
      T15,
      (c, f) =>
        framed(c, f, AM, 0.3, () => {
          gapMap(c, f.life);
          const swell = seg(f.t, T15.at[0] + 0.2, T15.at[0] + 1.2, ease.back);
          steer(c, 1, swell > 0.5 ? '$40' : '$2', swell);
        }),
      { cut: true },
    ),

  // A dotted path draws itself from Texas to the end of the track. The herd appears at its start.
  '1.6': (ctx) =>
    shot(ctx, T16, (c, f) =>
      framed(c, f, AM, 0.3, () => {
        gapMap(c, f.life);
        const away = seg(f.t, T16.at[0] + 0.1, T16.at[0] + 0.7, ease.io);
        steer(c, 1 - away, '$40', 1);
        lineTo(c, TRAIL, seg(f.t, T16.at[0] + 0.3, T16.at[0] + 2.3, ease.io), C.sun, 0.95, 3, 'dash');
        knot(c, seg(f.t, T16.at[1] + 0.2, T16.at[1] + 1.0, ease.out));
      }),
    ),

  // Rise straight up above the herd until it becomes a shape on the land.
  '1.7': (ctx) =>
    shot(
      ctx,
      T17,
      (c, f) =>
        framed(c, f, A1, 0.3, () => {
          const rise = seg(f.t, T17.at[0] + 0.6, T17.at[0] + 3.6, ease.io);
          if (rise < 1) plain(c, f, 1 - seg(rise, 0, 0.45));
          if (rise > 0.2) {
            c.save();
            c.globalAlpha *= seg(rise, 0.2, 0.6);
            overhead(c, f, { zoom: { s: lerp(3.2, 1, ease.out(rise)), x: 1150, y: 330 }, dust: 0.3 });
            c.restore();
          }
        }),
      { cut: true },
    ),
};
