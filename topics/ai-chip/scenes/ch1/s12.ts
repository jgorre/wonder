/**
 * 1.2: not in your phone. The point of light leaves the phone, crosses a globe, and comes
 * down at a vast, low building, where the lights come on.
 *
 * One continuous camera move: back from the phone until the whole globe is in view, then in
 * on the place where the light landed, until the globe's edge is the horizon.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { camera, glow, haze, rrect, streak } from '../../../../src/engine/house';
import { LOW } from '../../../../src/engine/atmosphere';
import { airAt, chapterAir, CHIP, CX, CY, spark } from '../../look';
import { building, BUILDING } from './symbols';

/** When things happen, in seconds. */
export const T12 = {
  seconds: 8.6,
  cues: [0.25, 2.0],
  phone: 0.3,
  /** The camera pulls back from the phone to the globe. */
  back: [1.9, 3.1],
  /** The light crosses the globe. */
  fly: [3.1, 4.55],
  /** The camera goes in on where it landed. */
  dive: [4.5, 7.5],
  /** The lights come on, from the middle outwards. */
  lights: 6.75,
};

/** The globe when all of it is in view. */
const G0 = { x: CX, y: CY + 15, r: 215 };
/** Where on its edge the light lands: this far round from the top. */
const ROUND = (48 * Math.PI) / 180;
const LAND: [number, number] = [G0.x + G0.r * Math.sin(ROUND), G0.y - G0.r * Math.cos(ROUND)];
/** Where the building's base ends up, and how wide the globe is by then. */
export const GROUND: [number, number] = [CX, 452];
const R_END = G0.r * 1800;

/** The light's path over the globe: up off the surface and down on the far edge. */
const path = (u: number): [number, number] => {
  const a = [CX, CY];
  const b = [836, -86];
  return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * LAND[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * LAND[1]];
};

/**
 * The globe: a dark ball with a lit edge and a few lines of latitude and longitude. `at` is
 * the point on its edge that the camera holds, `turn` how far round from the top that point is.
 * Far enough in, the edge is the horizon and the ball is the ground.
 */
function globe(c: Ctx, at: [number, number], r: number, turn: number, lines: number, a: number) {
  if (a <= 0.003) return;
  const gx = at[0] - r * Math.sin(turn);
  const gy = at[1] + r * Math.cos(turn);
  // only the part of the edge that can be in the picture: the circle may be hundreds of thousands of units across
  const half = Math.min(Math.PI, 2400 / r);
  const mid = turn - Math.PI / 2;
  const edge = () => {
    c.beginPath();
    const N = 120;
    for (let i = 0; i <= N; i++) {
      const th = mid - half + (2 * half * i) / N;
      const x = gx + r * Math.cos(th);
      const y = gy + r * Math.sin(th);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
  };
  c.save();
  c.globalAlpha *= a;
  // the ball: dark, a little lighter towards its edge
  edge();
  if (half < Math.PI) {
    // close the slice well below the picture
    const d = 2600;
    c.lineTo(gx + r * Math.cos(mid + half) - d * Math.cos(mid), gy + r * Math.sin(mid + half) - d * Math.sin(mid));
    c.lineTo(gx + r * Math.cos(mid - half) - d * Math.cos(mid), gy + r * Math.sin(mid - half) - d * Math.sin(mid));
  }
  c.closePath();
  // (a gradient across a circle this large loses its precision: close in, it runs straight down from the edge)
  const depth = Math.min(r, 260);
  const fill =
    r < 2000
      ? c.createRadialGradient(gx, gy, r - depth, gx, gy, r)
      : c.createLinearGradient(at[0] - depth * Math.sin(turn), at[1] + depth * Math.cos(turn), at[0], at[1]);
  fill.addColorStop(0, '#050620');
  fill.addColorStop(0.6, '#07082B');
  fill.addColorStop(1, '#0F0F45');
  c.fillStyle = fill;
  c.fill();

  if (lines > 0.003) {
    c.save();
    c.clip();
    c.translate(gx, gy);
    c.rotate(turn - ROUND);
    c.strokeStyle = rgba(CHIP.line, 0.3 * lines);
    c.lineWidth = 1;
    c.beginPath();
    for (const lat of [-0.66, -0.33, 0, 0.33, 0.66]) {
      const w = Math.sqrt(1 - lat * lat) * r;
      c.moveTo(-w, lat * r);
      c.lineTo(w, lat * r);
    }
    for (const lon of [0, 0.34, 0.66, 0.9]) {
      c.moveTo(lon * r, -r);
      c.ellipse(0, 0, Math.max(0.01, lon * r), r, 0, -Math.PI / 2, Math.PI * 1.5);
    }
    c.stroke();
    c.restore();
  }
  // its edge: a hairline of light, and the thin air above it
  c.globalCompositeOperation = 'lighter';
  edge();
  for (const [w, al] of [[16, 0.05], [6, 0.12], [1.6, 0.7]]) {
    c.strokeStyle = rgba(CHIP.pale, al);
    c.lineWidth = w;
    c.stroke();
  }
  c.restore();
}

/** The building on the ground, as the shot leaves it: every light on. 1.3 opens on exactly this. */
export function landed(c: Ctx, lit: (i: number) => number = () => 1, a = 1) {
  globe(c, GROUND, R_END, 0, 0, a);
  haze(c, GROUND[0], GROUND[1] - 30, 880, 150, CHIP.violet, 0.2 * a);
  c.save();
  c.translate(...GROUND);
  building(c, 1, lit, a);
  c.restore();
}

export function paint12(c: Ctx, f: Frame) {
  const { t } = f;
  const back = seg(t, T12.back[0], T12.back[1], ease.io);
  const fly = seg(t, T12.fly[0], T12.fly[1], ease.io);
  const dive = seg(t, T12.dive[0], T12.dive[1], ease.sine);
  const lit = (i: number) => seg(t, T12.lights + Math.abs(i - (BUILDING.slits - 1) / 2) * 0.075, T12.lights + Math.abs(i - (BUILDING.slits - 1) / 2) * 0.075 + 0.4, ease.out);
  const on = seg(t, T12.lights, T12.lights + 1.2);
  const air = chapterAir(11);
  const at = airAt(f, LOW, 0.75 - 0.25 * dive + 0.2 * on);

  camera(c, f.film, () => {
    air.behind(c, at);

    // The globe, from the moment the camera is far enough back to see it.
    const turn = ROUND * (1 - seg(dive, 0, 0.5, ease.io));
    const hold: [number, number] = [lerp(LAND[0], GROUND[0], seg(dive, 0, 0.62, ease.io)), lerp(LAND[1], GROUND[1], seg(dive, 0, 0.62, ease.io))];
    const r = G0.r * (dive > 0 ? 1800 ** dive : lerp(0.55, 1, seg(t, T12.back[0] + 0.45, T12.back[1] + 0.15, ease.out)));
    const seen = seg(t, T12.back[0] + 0.45, T12.back[1] - 0.1);
    if (seen > 0) {
      // (before the dive the globe is held by its middle, so it grows where the light is)
      const grip: [number, number] = dive > 0 ? hold : [G0.x + r * Math.sin(ROUND), G0.y - r * Math.cos(ROUND)];
      const near = seg(dive, 0.55, 1);
      if (near > 0) haze(c, hold[0], hold[1] - 30, 880, 150, CHIP.violet, 0.2 * near);
      globe(c, grip, r, turn, 1 - seg(dive, 0.05, 0.4), seen);
      // the building, where the light came down: too small to see until the camera is nearly there
      const size = r / R_END;
      if (size * BUILDING.w > 1.2) {
        c.save();
        c.translate(...hold);
        c.rotate(turn);
        c.scale(size, size);
        building(c, size, lit, seg(size * BUILDING.w, 1.2, 14));
        c.restore();
      }
    }

    // The phone: drawn in one stroke of light around the point; then the camera leaves it far behind.
    const drawn = seg(t, T12.phone, T12.phone + 0.9, ease.io);
    if (drawn > 0 && back < 1) {
      const s = lerp(1, 0.015, back);
      const w = 156;
      const h = 316;
      c.save();
      c.translate(CX, CY);
      c.scale(s, s);
      c.globalAlpha = 1 - seg(back, 0.55, 0.95);
      const glass = c.createLinearGradient(0, -h / 2, 0, h / 2);
      glass.addColorStop(0, rgba('#1B1A58', 0.5 * drawn));
      glass.addColorStop(1, rgba('#0C0C34', 0.5 * drawn));
      c.fillStyle = glass;
      rrect(c, -w / 2, -h / 2, w, h, 30);
      c.fill();
      const around = 2 * (w + h) - 8 * 30 + TAU * 30;
      c.setLineDash([around * drawn, around]);
      c.lineDashOffset = -around * 0.31;
      c.lineCap = 'round';
      c.strokeStyle = rgba(CHIP.pale, 0.85);
      c.lineWidth = 2 / Math.max(s, 0.2);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = rgba(CHIP.pale, 0.6 * seg(drawn, 0.8, 1));
      rrect(c, -17, -h / 2 + 15, 34, 5, 2.5);
      c.fill();
      c.restore();
    }

    // The point of light: at rest, then in flight with a tail, then down.
    const [x, y] = dive > 0 ? hold : path(fly);
    if (fly > 0 && fly < 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      const N = 28;
      for (let i = 0; i < N; i++) {
        const u0 = Math.max(0, fly - 0.5 * ((i + 1) / N));
        const u1 = Math.max(0, fly - 0.5 * (i / N));
        const [ax, ay] = path(u0);
        const [bx, by] = path(u1);
        const fade = (1 - i / N) ** 2;
        c.strokeStyle = rgba(CHIP.pale, 0.8 * fade);
        c.lineWidth = 0.6 + 4.4 * fade;
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(bx, by);
        c.stroke();
      }
      c.restore();
    }
    // it lands: one ripple along the ground
    const ripple = seg(t, T12.fly[1] - 0.05, T12.fly[1] + 0.9, ease.out);
    if (ripple > 0 && ripple < 1) {
      streak(c, x, y, 40 + 200 * ripple, 5, CHIP.pale, 0.8 * (1 - ripple) ** 1.5, dive > 0 ? turn : ROUND);
      glow(c, x, y, 60 + 80 * ripple, CHIP.pale, 0.5 * (1 - ripple));
    }
    // far away it is small; over the building it sinks into the lights it has switched on
    const size = lerp(1, 0.5, back) * (1 + 0.5 * Math.sin(Math.PI * fly)) * lerp(1, 1.5, seg(dive, 0.5, 0.9));
    spark(c, x, y - 60 * seg(dive, 0.55, 0.98, ease.io), size, 1 - on);
    air.over(c, at);
  });
  air.grain(c, at);
}
