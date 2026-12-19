/**
 * Light that leads the eye: the point of light a shot follows, the small light that carries
 * something from one place to another, its tail in flight, what happens where it lands, and
 * a line of light that draws itself.
 *
 * The soft lights themselves (`glow`, `haze`, `streak`, `shade`) are the engine's
 * (src/engine/house.ts, from the pilot) and are passed on from here unchanged.
 */
import { circle, clamp, rgba, type Ctx } from '../draw';
import { glow, haze, shade, spark as houseSpark, streak } from '../house';
import type { Palette } from './palette';

export { glow, haze, shade, streak };

type Pt = [x: number, y: number];

/**
 * The point of light the eye follows: a question in flight, the one grain, where the first
 * line will go. `s` is its size, 1 for one at rest in the middle of a frame.
 * Source: pilot 1.1, 1.2, 1.7 (topics/ai-chip/look.ts, `spark`); chip-v3 2.1, 3.1.
 */
export function spark(c: Ctx, p: Palette, x: number, y: number, s = 1, a = 1) {
  houseSpark(c, x, y, s, { skirt: p.halo, body: p.pale, hot: p.hot }, a);
}

/**
 * A small light that carries something: a product on its way to a sum, a station's light
 * falling into its chapter marker. No flare: there may be many, and none is the subject.
 * Source: pilot 1.7 (the five drops, s17.ts); chip-v3 2.2 (the products, s22.ts).
 */
export function bead(c: Ctx, p: Palette, x: number, y: number, s = 1, a = 1) {
  glow(c, x, y, 34 * s, p.halo, 0.7 * a);
  glow(c, x, y, 11 * s, p.hot, a);
}

/**
 * The tail of a light in flight: `path` gives where it is at 0..1 of its way, `u` how far it
 * has got. Draw the spark itself at `path(u)` afterwards.
 * Source: pilot 1.2, the question crossing the globe (s12.ts).
 */
export function comet(c: Ctx, p: Palette, path: (u: number) => Pt, u: number, tail = 0.5) {
  if (u <= 0 || u >= 1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  const N = 28;
  for (let i = 0; i < N; i++) {
    const [ax, ay] = path(Math.max(0, u - tail * ((i + 1) / N)));
    const [bx, by] = path(Math.max(0, u - tail * (i / N)));
    const fade = (1 - i / N) ** 2;
    c.strokeStyle = rgba(p.pale, 0.8 * fade);
    c.lineWidth = 0.6 + 4.4 * fade;
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();
  }
  c.restore();
}

/**
 * Something has arrived: one ring leaves it and is gone. `u` is 0..1 of the ring's life
 * (ease it out); it grows from `r0` by `grow`.
 * Source: pilot 1.1, the chat become a point (s11.ts).
 */
export function ripple(c: Ctx, p: Palette, x: number, y: number, u: number, r0 = 24, grow = 300) {
  if (u <= 0 || u >= 1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = rgba(p.pale, 0.5 * (1 - u) ** 1.5);
  c.lineWidth = 1.5;
  circle(c, x, y, r0 + grow * u);
  c.stroke();
  c.restore();
}

/**
 * The same, along the ground: a light comes down on a surface and one ripple runs out along
 * it. `angle` is the surface's.
 * Source: pilot 1.2, the question landing on the globe (s12.ts).
 */
export function landing(c: Ctx, p: Palette, x: number, y: number, u: number, angle = 0) {
  if (u <= 0 || u >= 1) return;
  streak(c, x, y, 40 + 200 * u, 5, p.pale, 0.8 * (1 - u) ** 1.5, angle);
  glow(c, x, y, 60 + 80 * u, p.pale, 0.5 * (1 - u));
}

/**
 * The one flash of a moment: a light goes in, an answer arrives. `u` is 0..1 of its life,
 * unrounded; `reach` is how far its streak runs along the level.
 * Source: pilot 1.2, the light entering the building (s12.ts), and the burst of 1.5's answer.
 */
export function flash(c: Ctx, p: Palette, x: number, y: number, u: number, reach = 760) {
  if (u <= 0 || u >= 1) return;
  const out = 1 - (1 - u) ** 3;
  glow(c, x, y, 90 + 300 * out, p.pale, 0.75 * (1 - u) ** 2);
  glow(c, x, y, 50 + 90 * out, p.hot, 0.9 * (1 - u) ** 3);
  streak(c, x, y, 80 + reach * out, 7, p.pale, 0.8 * (1 - u) ** 1.6);
}

/**
 * A line of light that draws itself: the first `u` of the way through `pts`. Returns where
 * its head is, for the light that leads it.
 *   'hair'  one hairline with a soft halo: an outline drawn in one stroke, a thread between
 *           two places. Source: pilot 1.2, the phone's outline (s12.ts); chip-v3 7.3 (s71.ts).
 *   'beam'  a beam: a wide skirt, a body and a hot core. Source: chip-v3 4.8, the light on
 *           its way from mirror to mirror (ch4/s48.ts, `beamAlong`).
 */
export function lightLine(c: Ctx, p: Palette, pts: Pt[], u: number, a = 1, weight: 'hair' | 'beam' = 'hair'): Pt {
  const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  const want = clamp(u) * lens.reduce((sum, l) => sum + l, 0);
  let head: Pt = pts[0];
  const trace = () => {
    let left = want;
    c.beginPath();
    c.moveTo(...pts[0]);
    head = pts[0];
    for (let i = 0; i < lens.length && left > 0; i++) {
      const part = Math.min(1, left / (lens[i] || 1));
      head = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * part, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * part];
      c.lineTo(...head);
      left -= lens[i];
    }
  };
  if (u <= 0 || a <= 0.003) return head;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (weight === 'beam') {
    for (const [w, col, al] of [[16, p.halo, 0.2], [6, p.pale, 0.45], [2, p.hot, 1]] as [number, string, number][]) {
      c.strokeStyle = rgba(col, al * a);
      c.lineWidth = w;
      trace();
      c.stroke();
    }
  } else {
    c.globalCompositeOperation = 'lighter';
    c.shadowColor = rgba(p.halo, 0.9);
    c.shadowBlur = 12;
    c.strokeStyle = rgba(p.pale, 0.85 * clamp(a));
    c.lineWidth = 1.5;
    trace();
    c.stroke();
  }
  c.restore();
  return head;
}

/**
 * Out of the dark: a picture comes up out of the canvas's own dark, or sinks into it, with
 * no edge. Fully dark at (x0, y0) and beyond, clear by (x1, y1). `color` is the dark: the
 * palette's `bg0`, or a card's face.
 * Source: the homepage wall, every card's dark face with its scene coming up out of it
 * (src/home/wall.ts, `shade`); chip-v3 6.4, the pictures sinking into the dark above the
 * slider (ch6/s62.ts).
 */
export function intoDark(c: Ctx, color: string, x0: number, y0: number, x1: number, y1: number) {
  const m = c.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i <= 8; i++) m.addColorStop(i / 8, rgba(color, 1 - (i / 8) ** 2 * (3 - (2 * i) / 8)));
  c.save();
  c.fillStyle = m;
  c.fillRect(-400, -400, 2400, 1700);
  c.restore();
}
