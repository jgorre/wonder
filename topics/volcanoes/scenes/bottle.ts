/**
 * volcanoes: the bottle, and what it turns into. One outline that is a glass bottle of fizzy
 * drink at one end and, at the other, the magma chamber under the mountain with the way up
 * out of it. The drink and the magma are the same body of light: dim and amber in the bottle
 * (a drink is not hot), glowing in the chamber.
 *
 * Used by Chapter 3 (the bottle, the chamber, the rise) and 4.2 (the bottle beside the mountain).
 */
import { clamp, ease, hexMix, lerp, rgba, TAU, type Ctx } from '../../../src/engine/draw';
import { glow, haze, streak } from '../../../src/engine/house-kit';
import { COLD, V } from '../look';

type Pt = [number, number];

/** The bottle, about its middle line: where its lip, shoulder and base are. */
export const BOTTLE = { x: 800, lip: 138, neck: 248, nw: 30, shoulder: 338, bw: 94, base: 592, level: 206 };
/** The chamber under the mountain, and the way up from it. */
export const DEEP = { x: 800, ground: 166, top: 200, cw: 56, y: 450, rx: 214, ry: 58 };

/** Where the way up leaves the chamber. */
export const JOIN = DEEP.y - DEEP.ry * Math.cos(Math.asin(DEEP.cw / DEEP.rx));

/** `n` points evenly along a line of points, by length. */
function evenly(raw: Pt[], n: number): Pt[] {
  const s = [0];
  for (let i = 1; i < raw.length; i++) s.push(s[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const out: Pt[] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const at = (s[s.length - 1] * i) / (n - 1);
    while (j < s.length - 1 && s[j] < at) j++;
    const k = (at - s[j - 1]) / (s[j] - s[j - 1] || 1);
    out.push([lerp(raw[j - 1][0], raw[j][0], k), lerp(raw[j - 1][1], raw[j][1], k)]);
  }
  return out;
}

const NECK = 20;
const BODY = 70;
/** The left half of the bottle, from its lip down to the middle of its base (about x = 0). */
const HALF_BOTTLE: Pt[] = (() => {
  const B = BOTTLE;
  const neck: Pt[] = Array.from({ length: NECK }, (_, i) => [-B.nw, lerp(B.lip, B.neck, i / (NECK - 1))]);
  const raw: Pt[] = [];
  // the shoulder
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const e = ease.io(u);
    raw.push([lerp(-B.nw, -B.bw, e), lerp(B.neck, B.shoulder, u)]);
  }
  // the side, the round of the base, the base
  raw.push([-B.bw, B.base - 30]);
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    raw.push([-B.bw + 30 * (1 - Math.cos(a)), B.base - 30 + 30 * Math.sin(a)]);
  }
  raw.push([0, B.base]);
  return [...neck, ...evenly(raw, BODY)];
})();
/** The left half of the chamber and the way up from it. */
const HALF_DEEP: Pt[] = (() => {
  const D = DEEP;
  const join = Math.asin(D.cw / D.rx);
  const yJoin = D.y - D.ry * Math.cos(join);
  const neck: Pt[] = Array.from({ length: NECK }, (_, i) => [-D.cw, lerp(D.top, yJoin, i / (NECK - 1))]);
  const raw: Pt[] = [];
  for (let i = 0; i <= 80; i++) {
    const a = lerp(join, Math.PI, i / 80);
    raw.push([-D.rx * Math.sin(a), D.y - D.ry * Math.cos(a)]);
  }
  return [...neck, ...evenly(raw, BODY)];
})();

/** The outline at `m` (0 the bottle, 1 the chamber): from the top of its left side, round the bottom, to the top of its right. */
export function outline(m: number): Pt[] {
  const e = ease.io(clamp(m));
  const x = lerp(BOTTLE.x, DEEP.x, e);
  const left = HALF_BOTTLE.map(([bx, by], i) => [lerp(bx, HALF_DEEP[i][0], e), lerp(by, HALF_DEEP[i][1], e)] as Pt);
  return [...left.map(([px, py]) => [x + px, py] as Pt), ...left.reverse().map(([px, py]) => [x - px, py] as Pt)];
}

/** Half the bottle's inside width at height `y`. */
export function halfWidth(y: number): number {
  for (let i = 1; i < HALF_BOTTLE.length; i++) {
    if (HALF_BOTTLE[i][1] >= y) {
      const a = HALF_BOTTLE[i - 1];
      const b = HALF_BOTTLE[i];
      return -lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1] || 1));
    }
  }
  return 0;
}

export interface VesselNow {
  /** 0 the bottle, 1 the chamber. */
  m?: number;
  /** 0..1: how hot what is in it glows. A drink does not; magma does. */
  hot?: number;
  /** Where the top of what is in it stands (stage y). */
  level?: number;
  /** 0..1: the whole of it; and the liquid alone. */
  a?: number;
  liquid?: number;
  /** 0..1: the liquid above the chamber alone (what has come up the way out of it). */
  upper?: number;
  /** Hairlines stay hairlines when it is drawn small. */
  px?: number;
  clock?: number;
}

/** The bottle, or the chamber, with what is in it. */
export function vessel(c: Ctx, now: VesselNow = {}) {
  const o = { m: 0, hot: 0, level: BOTTLE.level, a: 1, liquid: 1, upper: 1, px: 1, clock: 0, ...now };
  if (o.a <= 0.003) return;
  const pts = outline(o.m);
  const bottom = Math.max(...pts.map((p) => p[1]));
  const cx = lerp(BOTTLE.x, DEEP.x, ease.io(clamp(o.m)));
  const shape = () => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  };
  c.save();
  c.globalAlpha *= clamp(o.a);
  const breath = 0.94 + 0.06 * Math.sin(o.clock * 1.1);
  // the light of what is in it, on the dark around it
  if (o.hot > 0.003 && o.liquid > 0.003) {
    const mid = lerp(o.level, bottom, 0.6);
    glow(c, cx, mid, 420, V.halo, 0.34 * o.hot * o.liquid * breath);
  }
  // the glass: the faintest body, so the bottle is a thing and not a line
  c.fillStyle = rgba(COLD.pale, 0.05 * (1 - o.m));
  shape();
  c.fill();
  // what is in it
  if (o.liquid > 0.003) {
    c.save();
    shape();
    c.clip();
    const drink = c.createLinearGradient(0, o.level, 0, bottom);
    drink.addColorStop(0, rgba(hexMix('#E9B45C', V.pale, o.hot), lerp(0.42, 1, o.hot) * o.liquid));
    drink.addColorStop(0.5, rgba(hexMix('#D08A34', V.halo, o.hot), lerp(0.5, 1, o.hot) * o.liquid));
    drink.addColorStop(1, rgba(hexMix('#A85E20', '#D8471A', o.hot), lerp(0.6, 1, o.hot) * o.liquid));
    c.fillStyle = drink;
    if (o.upper < 1 && o.level < JOIN) {
      c.fillRect(cx - 400, JOIN, 800, bottom - JOIN + 2);
      c.globalAlpha *= clamp(o.upper);
      c.fillRect(cx - 400, o.level, 800, JOIN - o.level);
      c.globalAlpha /= clamp(o.upper) || 1;
    } else c.fillRect(cx - 400, o.level, 800, bottom - o.level + 2);
    // (a drink, clear, with the soft light coming through it)
    if (o.hot < 0.997) haze(c, cx, lerp(o.level, bottom, 0.55), 110, (bottom - o.level) * 0.5, '#F2C672', 0.3 * (1 - o.hot) * o.liquid);
    // its white-hot heart, where there is most of it
    if (o.hot > 0.003) {
      const wide = Math.max(...pts.map((p) => Math.abs(p[0] - cx)));
      haze(c, cx, lerp(o.level, bottom, 0.62), wide * 0.8, (bottom - o.level) * 0.42, V.hot, 0.6 * o.hot * o.liquid * breath);
    }
    // the top of a liquid
    c.fillStyle = rgba(hexMix('#F0C27A', V.hot, o.hot), 0.7 * o.liquid * (o.level < JOIN ? o.upper : 1));
    c.fillRect(cx - 400, o.level, 800, 1.6 / o.px);
    c.restore();
  }
  // its outline: glass, cold and clear; or the rock's edge
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.strokeStyle = rgba(hexMix(COLD.pale, V.line, o.m), lerp(0.85, 0.55, o.m));
  c.lineWidth = lerp(1.8, 1.3, o.m) / o.px;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (o.m > 0.5) c.closePath();
  c.stroke();
  // the light the glass catches: one long line down its side
  const glass = 1 - clamp(o.m * 2.5);
  if (glass > 0.003) {
    c.strokeStyle = rgba(COLD.snow, 0.34 * glass);
    c.lineWidth = 3 / o.px;
    c.beginPath();
    c.moveTo(BOTTLE.x - BOTTLE.bw + 16, BOTTLE.shoulder + 14);
    c.lineTo(BOTTLE.x - BOTTLE.bw + 16, BOTTLE.base - 60);
    c.stroke();
    c.strokeStyle = rgba(COLD.snow, 0.22 * glass);
    c.lineWidth = 2 / o.px;
    c.beginPath();
    c.moveTo(BOTTLE.x - BOTTLE.nw + 9, BOTTLE.lip + 22);
    c.lineTo(BOTTLE.x - BOTTLE.nw + 9, BOTTLE.neck - 12);
    c.stroke();
  }
  c.restore();
}

/**
 * The cap. `lift` is 0 on the bottle and 1 off it (up and aside, tilted); `glint` the highlight
 * it catches.
 */
export function cap(c: Ctx, o: { lift?: number; a?: number; glint?: number; px?: number; clock?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const lift = ease.io(clamp(o.lift ?? 0));
  const px = o.px ?? 1;
  const B = BOTTLE;
  c.save();
  c.globalAlpha *= a;
  c.translate(B.x + 104 * lift ** 1.6, B.lip - 4 - 58 * lift);
  c.rotate(0.62 * lift);
  const w = B.nw + 9;
  c.fillStyle = rgba(hexMix(V.hi, COLD.pale, 0.35), 0.95);
  c.beginPath();
  c.roundRect(-w, -20, w * 2, 26, [8, 8, 3, 3]);
  c.fill();
  c.strokeStyle = rgba(COLD.snow, 0.8);
  c.lineWidth = 1.4 / px;
  c.stroke();
  // its ribbed edge
  c.strokeStyle = rgba(COLD.snow, 0.3);
  c.lineWidth = 1 / px;
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(i * 10, -4);
    c.lineTo(i * 10, 4);
    c.stroke();
  }
  // the highlight it catches
  const g = (o.glint ?? 1) * (0.8 + 0.2 * Math.sin((o.clock ?? 0) * 1.3));
  if (g > 0.003) {
    c.globalCompositeOperation = 'lighter';
    glow(c, -w + 16, -14, 46, COLD.pale, 0.5 * g);
    streak(c, -w + 16, -14, 44, 3.2, COLD.snow, 0.9 * g);
    streak(c, -w + 16, -14, 3.2, 30, COLD.snow, 0.8 * g);
  }
  c.restore();
}

/** A bubble of gas: a small ring of light. On something that glows it is a dark hollow with a bright rim. */
export function bubble(c: Ctx, x: number, y: number, r: number, a = 1, onHot = 0, px = 1) {
  if (a <= 0.003 || r <= 0.25) return;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = rgba(hexMix(COLD.pale, V.bg1, onHot), lerp(0.14, 0.7, onHot) * a);
  c.fill();
  c.strokeStyle = rgba(hexMix(COLD.snow, V.hot, onHot), lerp(0.85, 0.95, onHot) * a);
  c.lineWidth = Math.max(1 / px, Math.min(1.8, r * 0.3));
  c.stroke();
  if (r > 3) {
    c.strokeStyle = rgba('#FFFFFF', 0.7 * a);
    c.lineWidth = Math.max(0.8 / px, r * 0.13);
    c.beginPath();
    c.arc(x, y, r * 0.58, Math.PI * 1.1, Math.PI * 1.45);
    c.stroke();
  }
}
