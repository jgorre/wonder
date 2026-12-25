/**
 * bank: the film's own look. An emerald night.
 *
 * Three kinds of thing are ever lit, and the viewer learns to tell them apart:
 *   numbers    money in an account: numerals of pale green light. Most money is only this.
 *   gold       cash you can hold: the one warm, solid thing in the film, and there is little of it.
 *   a promise  a slip drawn in light, with nothing inside it: far less solid than either.
 *
 * Everything is painted on the canvas as a function of one clock that never stops, so a shot's
 * motion simply runs on while the viewer waits on the arrow (BIBLE, "A shot never ends on a
 * frozen frame"). Things that recur across chapters live here; a shot's own props live with it.
 */
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/newsreader/wght-italic.css';
import './look.css';
import { AIR, atmosphere, bloom } from '../../src/engine/atmosphere';
import type { Frame } from '../../src/engine/canvas';
import { cached, circle, clamp, ease, H, lerp, offscreen, prng, rgba, rr, seg, TAU, W, type Ctx } from '../../src/engine/draw';
import { glow, haze, SANS, SERIF, streak } from '../../src/engine/house';
import type { Scene, SceneContext } from '../../src/engine/types';
import { splitSentences } from '../../src/engine/util';
import manifest from './voice/manifest.json';

export { cached, circle, clamp, ease, glow, offscreen, haze, lerp, rgba, rr, seg, streak, TAU, W, H, SANS, SERIF, type Ctx, type Frame };
export const MONO = '"JetBrains Mono Variable", ui-monospace, Menlo, monospace';

/** The palette: green from black to white, and one gold. */
export const G = {
  night0: '#010504',
  night1: '#03120D',
  deep: '#06291E',
  forest: '#0A4A36',
  emerald: '#0F8E66',
  jade: '#27D9A1',
  mint: '#8DFFD5',
  pale: '#D6FFEE',
  hot: '#F5FFFA',
  teal: '#0A3F4A',
  ink: '#E9FFF5',
  dim: '#78B09B',
  faint: '#3C6A5A',
  gold: '#F2C462',
  goldHi: '#FFEBB0',
  goldDeep: '#8E5F18',
};

/** Made-up example amounts, the same all through (checks/onscreen-facts.md). */
export const BALANCE = 2000;
/** Where things stand: the ground line of the picture. */
export const FLOOR = 548;

// ---------------------------------------------------------------- the clock

const clips = (manifest as { shots: Record<string, { seconds: number }[]> }).shots;

export interface Pace {
  /** The moment the last sentence has been said. */
  total: number;
  /** A moment `f` of the way through sentence k (0: as it begins, 1: as it ends). */
  at(k: number, f?: number): number;
}

/** The shot's sentences, timed to the narrator's clips: one after another, with a breath between. */
function pace(ctx: SceneContext): Pace {
  const from: number[] = [];
  const to: number[] = [];
  let t = 0.5;
  splitSentences(ctx.shot.words).forEach((s, k) => {
    const seconds = clips[ctx.shot.id]?.[k]?.seconds ?? 0.4 + s.split(/\s+/).length / 2.6;
    ctx.cue(k, t);
    from.push(t);
    to.push(t + seconds);
    t += seconds + 0.45;
  });
  return {
    total: to[to.length - 1],
    at: (k, f = 0) => {
      if (k >= from.length) throw new Error(`${ctx.shot.id} has no sentence ${k + 1}`);
      return lerp(from[k], to[k], f);
    },
  };
}

/** Paints one whole frame. `t` is the shot's clock; `f.film` the film's, for what drifts across cuts. */
export type Draw = (c: Ctx, t: number, P: Pace, f: Frame) => void;

/**
 * A shot. `draw` paints the whole frame at time t. t follows the shot's timeline to the end of
 * its motion, then runs on in real time for as long as the viewer waits.
 */
export const shot = (draw: Draw): Scene => shotWith(() => draw);
/** The same, for a shot that sets something up first (a touch moment). */
export function shotWith(make: (ctx: SceneContext, P: Pace) => Draw): Scene {
  return (ctx) => {
    const P = pace(ctx);
    const draw = make(ctx, P);
    const seconds = P.total + 1;
    let held = -1;
    const clock = (f: Frame) => {
      if (f.t < seconds - 0.001) {
        held = -1;
        return f.t;
      }
      if (!f.live) return seconds;
      if (held < 0 || held > f.life) held = f.life;
      return seconds + f.life - held;
    };
    ctx.look('house');
    ctx.ownLoop();
    ctx.paint(
      (c, f) => {
        c.save();
        c.lineCap = 'round';
        c.lineJoin = 'round';
        draw(c, clock(f), P, f);
        c.restore();
      },
      { seconds, ambient: true },
    );
  };
}

// ---------------------------------------------------------------- motion

/** 0 → 1 from a, over d seconds, eased. */
export const rise = (t: number, a: number, d = 0.7, e = ease.io) => seg(t, a, a + d, e);
/** Where t is in a cycle, 0..1. */
export const cyc = (t: number, period: number, off = 0) => (((t / period + off) % 1) + 1) % 1;
/** Soft in, soft out, across u 0..1. */
export const env = (u: number, edge = 0.14) => clamp(u / edge) * clamp((1 - u) / edge);
/** A soft settle with a little overshoot. */
export const settle = (t: number, a: number, d = 0.8) => seg(t, a, a + d, ease.back);
/**
 * Things that set off one after another, for ever: number k leaves at t0 + k * every and takes
 * `lasts` seconds. It starts from nothing and has no end, so it has no restart to see.
 */
export function stream(t: number, t0: number, every: number, lasts: number, each: (u: number, k: number) => void) {
  if (t < t0) return;
  for (let k = Math.max(0, Math.ceil((t - t0 - lasts) / every)); k <= Math.floor((t - t0) / every); k++) each(clamp((t - t0 - k * every) / lasts), k);
}
/** A fixed scatter: the same number for the same n, every time. */
export const noise = (n: number) => {
  let h = Math.imul(Math.round(n) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** A slow, smooth wander in -1..1: three sines that never line up. */
export const wander = (t: number, n: number) => (Math.sin(t * 0.61 + n * 12.9) + Math.sin(t * 0.37 + n * 78.2) * 0.7 + Math.sin(t * 1.13 + n * 37.7) * 0.4) / 2.1;

/** Draw at an opacity; nothing at all when it is invisible. */
export function fade(c: Ctx, a: number, draw: () => void) {
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  draw();
  c.restore();
}
/** Draw moved, turned and scaled about a point. */
export function about(c: Ctx, x: number, y: number, o: { dx?: number; dy?: number; turn?: number; s?: number; sx?: number; sy?: number }, draw: () => void) {
  c.save();
  c.translate(x + (o.dx ?? 0), y + (o.dy ?? 0));
  c.rotate(o.turn ?? 0);
  c.scale(Math.max((o.s ?? 1) * (o.sx ?? 1), 0.0001), Math.max((o.s ?? 1) * (o.sy ?? 1), 0.0001));
  c.translate(-x, -y);
  draw();
  c.restore();
}
/** Draw as light: what overlaps burns towards white. */
export function lit(c: Ctx, draw: () => void) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  draw();
  c.restore();
}

// ---------------------------------------------------------------- the night

const grainOf = atmosphere(AIR.bank, { seed: 1, light: [800, 320], grain: 0.055 });

export interface Night {
  /** Where the shot's light pools. */
  light?: [number, number];
  /** How much of it, 0..1. */
  power?: number;
  /** The ground line, or null for open dark. */
  floor?: number | null;
  /** How much dust hangs in the air, 0..1. */
  dust?: number;
  /** How much of the floor is there, 0..1. */
  ground?: number;
}

/** The dark the film lives in: a deep green night, a pool of light, a floor that catches it, slow dust. */
export function night(c: Ctx, f: Frame, o: Night = {}) {
  const [lx, ly] = o.light ?? [800, 300];
  const power = o.power ?? 1;
  const base = cached('bank-night', () => {
    const [cv, g] = offscreen(W / 2, H / 2);
    g.scale(0.5, 0.5);
    const lin = g.createLinearGradient(0, 0, 0, H);
    lin.addColorStop(0, G.night0);
    lin.addColorStop(0.62, G.night1);
    lin.addColorStop(1, '#020C09');
    g.fillStyle = lin;
    g.fillRect(0, 0, W, H);
    return cv;
  });
  c.drawImage(base, 0, 0, W, H);
  // the air, lit: a green pool where the subject is, a cooler one far off to one side, and the dark all round
  haze(c, lx, ly, 900, 600, G.forest, 0.5 * power);
  haze(c, lx, ly - 10, 480, 340, G.emerald, 0.2 * power);
  haze(c, lx > 800 ? 60 : 1540, 60, 760, 520, G.teal, 0.42);
  // light falling from above the frame: a soft cone, and two thin shafts that drift across it
  lit(c, () => {
    const cone = c.createLinearGradient(0, -40, 0, 620);
    cone.addColorStop(0, rgba(G.jade, 0.085 * power));
    cone.addColorStop(0.55, rgba(G.emerald, 0.05 * power));
    cone.addColorStop(1, rgba(G.emerald, 0));
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(lx - 90, -40);
    c.lineTo(lx + 90, -40);
    c.lineTo(lx + 470, 620);
    c.lineTo(lx - 470, 620);
    c.fill();
    for (let n = 0; n < 3; n++) {
      const sway = Math.sin(f.film * (0.09 + n * 0.035) + n * 2.1);
      const x0 = lx + (n - 1) * 150 + sway * 40;
      const shaft = c.createLinearGradient(0, -40, 0, 600);
      shaft.addColorStop(0, rgba(G.mint, 0.05 * power));
      shaft.addColorStop(1, rgba(G.mint, 0));
      c.fillStyle = shaft;
      c.beginPath();
      c.moveTo(x0 - 14, -40);
      c.lineTo(x0 + 22, -40);
      c.lineTo(x0 + 22 + (n - 1) * 240 + 110, 600);
      c.lineTo(x0 - 14 + (n - 1) * 240 - 60, 600);
      c.fill();
    }
  });
  const floor = o.floor === undefined ? FLOOR : o.floor;
  const ground = o.ground ?? 1;
  if (floor !== null && ground > 0.004) {
    c.save();
    c.globalAlpha *= ground;
    // the floor: dark glass. A hairline of horizon, and the light lying on it
    c.save();
    const sheen = c.createLinearGradient(0, floor, 0, floor + 170);
    sheen.addColorStop(0, rgba(G.emerald, 0.16 * power));
    sheen.addColorStop(0.35, rgba(G.forest, 0.1 * power));
    sheen.addColorStop(1, rgba(G.forest, 0));
    c.fillStyle = sheen;
    c.fillRect(0, floor, W, 170);
    c.globalCompositeOperation = 'lighter';
    const line = c.createLinearGradient(lx - 760, 0, lx + 760, 0);
    line.addColorStop(0, rgba(G.jade, 0));
    line.addColorStop(0.5, rgba(G.mint, 0.32 * power));
    line.addColorStop(1, rgba(G.jade, 0));
    c.fillStyle = line;
    c.fillRect(lx - 760, floor - 0.75, 1520, 1.5);
    c.restore();
    haze(c, lx, floor + 26, 620, 60, G.emerald, 0.2 * power);
    c.restore();
  }
  // dust: far, slow, and never still
  const dust = o.dust ?? 1;
  if (dust > 0.01) {
    const rand = prng(41);
    lit(c, () => {
      for (let n = 0; n < 54; n++) {
        const depth = 0.35 + rand() * 0.65;
        const x = ((rand() * (W + 80) + f.film * (3 + rand() * 7) * depth) % (W + 80)) - 40;
        const y = rand() * 620 + Math.sin(f.film * (0.13 + rand() * 0.2) + n) * 9;
        const tw = 0.55 + 0.45 * Math.sin(f.film * (0.5 + rand() * 0.9) + n * 2.3);
        const near = 1 - clamp(Math.hypot(x - lx, y - ly) / 900);
        const a = (0.1 + 0.5 * near) * tw * dust * depth;
        const r = (0.6 + rand() * 1.5) * depth;
        glow(c, x, y, r * 9, G.jade, a * 0.5);
        c.fillStyle = rgba(G.mint, Math.min(1, a));
        circle(c, x, y, r);
        c.fill();
      }
      // a few points of light far out of focus, at the edges of the frame
      const far = prng(77);
      for (let n = 0; n < 7; n++) {
        const side = n % 2 ? 1 : -1;
        const x = 800 + side * (470 + far() * 330) + Math.sin(f.film * 0.07 + n * 1.9) * 26;
        const y = 40 + far() * 520 + Math.cos(f.film * 0.09 + n) * 14;
        const r = 26 + far() * 56;
        const a = (0.035 + far() * 0.04) * dust * (0.7 + 0.3 * Math.sin(f.film * 0.3 + n * 1.3));
        const disc = cached('bank-bokeh', () => {
          const [cv, g] = offscreen(128, 128);
          const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
          for (const [stop, alpha] of [[0, 0.55], [0.72, 0.6], [0.9, 0.95], [0.96, 0.6], [1, 0]]) grad.addColorStop(stop, rgba(G.jade, alpha));
          g.fillStyle = grad;
          g.fillRect(0, 0, 128, 128);
          return cv;
        });
        c.globalAlpha = a;
        c.drawImage(disc, x - r, y - r, r * 2, r * 2);
      }
      c.globalAlpha = 1;
    });
  }
}

/** The last things on every frame: light bleeds into the air, the corners fall away, a little grain. */
export function finish(c: Ctx, f: Frame, o: { bloom?: number } = {}) {
  bloom(c, o.bloom ?? 0.42);
  const vig = cached('bank-vignette', () => {
    const [cv, g] = offscreen(W / 4, H / 4);
    g.scale(0.25, 0.25);
    const rad = g.createRadialGradient(W / 2, 330, 420, W / 2, 330, 1060);
    rad.addColorStop(0, 'rgba(0,4,3,0)');
    rad.addColorStop(0.6, 'rgba(0,4,3,0.34)');
    rad.addColorStop(1, 'rgba(0,4,3,0.86)');
    g.fillStyle = rad;
    g.fillRect(0, 0, W, H);
    return cv;
  });
  c.drawImage(vig, 0, 0, W, H);
  grainOf.grain(c, { k: f.k });
}

/**
 * A camera that is never quite still, and may push in a little: `zoom` 1 is the plain frame.
 * It breathes on the film's clock, so it runs on across a cut.
 */
export function camera(c: Ctx, f: Frame, o: { zoom?: number; at?: [number, number]; dx?: number; dy?: number }, draw: () => void) {
  const [ax, ay] = o.at ?? [W / 2, 320];
  const s = (o.zoom ?? 1) * (1.012 + 0.006 * Math.sin(f.film * 0.4));
  c.save();
  c.translate(ax + (o.dx ?? 0) + 4 * Math.sin(f.film * 0.21), ay + (o.dy ?? 0) + 3 * Math.sin(f.film * 0.29 + 1));
  c.scale(s, s);
  c.translate(-ax, -ay);
  draw();
  c.restore();
}

/** What stands on the floor is seen in it: the same drawing, upside down, sinking into the dark. */
export function mirror(c: Ctx, floor: number, a: number, draw: () => void) {
  if (a <= 0.004) return;
  c.save();
  c.beginPath();
  c.rect(0, floor, W, 200);
  c.clip();
  c.save();
  c.translate(0, floor * 2);
  c.scale(1, -1);
  c.globalAlpha *= a;
  draw();
  c.restore();
  // it sinks: the floor's own dark comes up over it
  const sink = c.createLinearGradient(0, floor, 0, floor + 130);
  sink.addColorStop(0, 'rgba(2,13,10,0.05)');
  sink.addColorStop(1, 'rgba(2,13,10,1)');
  c.fillStyle = sink;
  c.fillRect(0, floor, W, 200);
  c.restore();
}

// ---------------------------------------------------------------- words in the picture


export interface Type {
  size?: number;
  col?: string;
  a?: number;
  align?: CanvasTextAlign;
  weight?: number;
  /** A halo of this colour behind the letters. */
  halo?: string;
  haloSize?: number;
}

/** A short name for something: small capitals, widely spaced. */
export function caps(c: Ctx, str: string, x: number, y: number, o: Type = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const size = o.size ?? 15;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${o.weight ?? 600} ${size}px ${SANS}`;
  const track = size * 0.24;
  c.letterSpacing = `${track}px`;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.col ?? G.dim;
  if (o.halo) {
    c.shadowColor = o.halo;
    c.shadowBlur = (o.haloSize ?? size) * 1.2;
  }
  const al = o.align ?? 'center';
  c.fillText(str.toUpperCase(), x + (al === 'center' ? track / 2 : al === 'right' ? track : 0), y);
  c.restore();
}

/** Words said quietly in the picture: the serif, in italics. */
export function said(c: Ctx, str: string, x: number, y: number, o: Type & { upright?: boolean } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${o.upright ? '' : 'italic '}${o.weight ?? 420} ${o.size ?? 30}px ${SERIF}`;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.col ?? G.ink;
  if (o.halo) {
    c.shadowColor = o.halo;
    c.shadowBlur = o.haloSize ?? (o.size ?? 30) * 0.7;
  }
  c.fillText(str, x, y);
  c.restore();
}

/**
 * A number, set so that it can count: every digit has the same room, so nothing jitters as
 * the digits change. Centred on x (or aligned), in the sans.
 */
export function figures(c: Ctx, str: string, x: number, y: number, o: Type & { font?: string } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const size = o.size ?? 40;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${o.weight ?? 600} ${size}px ${o.font ?? SANS}`;
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillStyle = o.col ?? G.hot;
  if (o.halo) {
    c.shadowColor = o.halo;
    c.shadowBlur = o.haloSize ?? size * 0.5;
  }
  const cell = c.measureText('0').width * 1.02;
  const widths = [...str].map((ch) => (/\d/.test(ch) ? cell : c.measureText(ch).width));
  const total = widths.reduce((p, q) => p + q, 0);
  let px = o.align === 'left' ? x : o.align === 'right' ? x - total : x - total / 2;
  [...str].forEach((ch, i) => {
    c.fillText(ch, px + widths[i] / 2, y);
    px += widths[i];
  });
  c.restore();
}

/** A question, hanging in the air. */
export function ask(c: Ctx, x: number, y: number, size: number, t: number, a = 1, col = G.pale) {
  if (a <= 0.004) return;
  const bob = Math.sin(t * 1.3 + x * 0.01) * size * 0.05;
  glow(c, x, y + bob, size * 1.25, G.emerald, 0.4 * a);
  said(c, '?', x, y + bob, { size, a, col, weight: 400, halo: rgba(G.jade, 0.9), haloSize: size * 0.3 });
}

// ---------------------------------------------------------------- light, drawn

/** A path stroked as light: a wide soft skirt, a body, a hot core. `path` lays the path down. */
export function beam(c: Ctx, path: () => void, o: { w?: number; col?: string; hot?: string; a?: number; dash?: number[]; off?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const w = o.w ?? 2;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.setLineDash(o.dash ?? []);
  c.lineDashOffset = -(o.off ?? 0);
  for (const [k, alpha, col] of [
    [9, 0.07, o.col ?? G.jade],
    [4, 0.16, o.col ?? G.jade],
    [1.6, 0.6, o.col ?? G.jade],
    [0.7, 0.9, o.hot ?? G.pale],
  ] as const) {
    c.globalAlpha = clamp(a * alpha);
    c.strokeStyle = col;
    c.lineWidth = w * k;
    path();
    c.stroke();
  }
  c.restore();
}

/** A point on a curve through one control point. */
export const onCurve = (p: number[], u: number): [number, number] => {
  const v = 1 - u;
  return [v * v * p[0] + 2 * v * u * p[2] + u * u * p[4], v * v * p[1] + 2 * v * u * p[3] + u * u * p[5]];
};
/** The part of that curve from 0 to u, as a path. `p` is [x0, y0, qx, qy, x1, y1]. */
export function curveTo(c: Ctx, p: number[], u = 1) {
  const [x0, y0, qx, qy] = p;
  const [x1, y1] = onCurve(p, u);
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(lerp(x0, qx, u), lerp(y0, qy, u), x1, y1);
}

/** A small bright thing in flight. */
export function bead(c: Ctx, x: number, y: number, s = 1, a = 1, col = G.mint) {
  if (a <= 0.004) return;
  glow(c, x, y, 46 * s, col === G.mint ? G.emerald : G.goldDeep, 0.5 * a);
  glow(c, x, y, 16 * s, col, 0.9 * a);
  c.save();
  c.globalAlpha *= clamp(a);
  c.fillStyle = col === G.mint ? G.hot : G.goldHi;
  circle(c, x, y, 2.6 * s);
  c.fill();
  c.restore();
}

// ---------------------------------------------------------------- the phone

export interface Phone {
  a?: number;
  /** The number in the app; null for an app with nothing in it yet. */
  amount?: number | null;
  /** How brightly the screen is lit, 0..1. */
  lit?: number;
  /** How far the paycheck's line has arrived in the list, 0..1. */
  pay?: number;
  /** The number, swelling for a moment as it lands, 0..1. */
  pop?: number;
  /** How much the number itself glows, 0..1. */
  shine?: number;
  /** How far it is turned about its upright axis, in radians: positive brings its right edge nearer. */
  turn?: number;
}

/** How far above the phone the eye is: what a turn does to its level lines. */
const PITCH = 0.2;
/** Where a point of an upright phone at (cx, cy) is on screen once the phone is turned. */
export const turned = (cx: number, _cy: number, turn: number, x: number, y: number): [number, number] => [cx + (x - cx) * Math.cos(turn), y + (x - cx) * Math.sin(turn) * PITCH];

/** Where the number sits in a phone drawn at (cx, cy) with height h. */
export const numberAt = (cx: number, cy: number, h: number): [number, number] => [cx, cy - h * 0.115];

/** The viewer's phone, with the number in the app. */
export function phone(c: Ctx, cx: number, cy: number, h: number, o: Phone = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const on = o.lit ?? 1;
  const w = h * 0.488;
  const [x, y] = [cx - w / 2, cy - h / 2];
  const R = w * 0.165;
  const pad = w * 0.04;
  const [nx, ny] = numberAt(cx, cy, h);
  const turn = o.turn ?? 0;
  c.save();
  c.globalAlpha *= clamp(a);
  // the screen's light, in the air around it
  glow(c, cx, cy - h * 0.06, h * 1.05, G.emerald, 0.3 * on);
  glow(c, cx, cy, h * 0.6, G.jade, 0.1 * on);
  const face = () => {
    c.translate(cx, cy);
    c.transform(Math.cos(turn), Math.sin(turn) * PITCH, 0, 1, 0, 0);
    c.translate(-cx, -cy);
  };
  // its thickness: the back, and the side that the turn shows
  const deep = h * 0.034;
  for (let i = 9; i >= 1; i--) {
    c.save();
    c.translate((Math.sin(turn) * deep * i) / 9, (-deep * 0.16 * i) / 9);
    face();
    c.fillStyle = i === 9 ? '#1B3A30' : i > 6 ? '#0D1E19' : '#06100D';
    rr(c, x, y, w, h, R);
    c.fill();
    if (i === 9) {
      c.strokeStyle = rgba(G.jade, 0.5);
      c.lineWidth = 1;
      c.stroke();
    }
    c.restore();
  }
  face();
  // the body: dark metal
  const body = c.createLinearGradient(x, y, x + w, y + h);
  body.addColorStop(0, '#16261F');
  body.addColorStop(0.5, '#08110E');
  body.addColorStop(1, '#030706');
  c.fillStyle = body;
  rr(c, x, y, w, h, R);
  c.fill();
  // its edge catches the light: brightest top left, lost bottom right
  const rim = c.createLinearGradient(x, y, x + w, y + h);
  rim.addColorStop(0, rgba(G.pale, 0.95));
  rim.addColorStop(0.3, rgba(G.jade, 0.55));
  rim.addColorStop(0.62, rgba(G.emerald, 0.16));
  rim.addColorStop(1, rgba(G.jade, 0.5));
  c.strokeStyle = rim;
  c.lineWidth = Math.max(1.2, h * 0.0045);
  rr(c, x, y, w, h, R);
  c.stroke();
  // the screen
  c.save();
  rr(c, x + pad, y + pad, w - pad * 2, h - pad * 2, R - pad);
  c.clip();
  const scr = c.createLinearGradient(0, y, 0, y + h);
  scr.addColorStop(0, '#04241A');
  scr.addColorStop(0.45, '#031A13');
  scr.addColorStop(1, '#010A07');
  c.fillStyle = scr;
  c.fillRect(x, y, w, h);
  glow(c, nx, ny, w * 0.95, G.emerald, (0.32 + 0.3 * (o.shine ?? 0)) * on);
  glow(c, nx, ny + h * 0.01, w * 0.5, G.jade, (0.12 + 0.3 * (o.shine ?? 0)) * on);
  // the app
  const ui = clamp(on * 1.3);
  caps(c, 'your account', cx, ny - h * 0.105, { size: h * 0.027, col: G.dim, a: ui });
  if (o.amount !== null) {
    const s = 1 + 0.09 * (o.pop ?? 0);
    about(c, nx, ny, { s }, () =>
      figures(c, Math.round(o.amount ?? BALANCE).toLocaleString('en-US'), nx, ny, {
        size: h * 0.122,
        weight: 600,
        col: G.hot,
        a: ui,
        halo: rgba(G.jade, 0.55 + 0.45 * (o.shine ?? 0)),
        haloSize: h * (0.03 + 0.05 * (o.shine ?? 0)),
      }),
    );
  }
  // what has come and gone: the paycheck's line arrives at the top and the rest make room
  const pay = o.pay ?? 1;
  const rowH = h * 0.088;
  const top = cy + h * 0.045;
  const [lx, rx] = [x + w * 0.13, x + w * 0.87];
  c.fillStyle = rgba(G.jade, 0.16 * ui);
  c.fillRect(lx, top - rowH * 0.62, rx - lx, 1);
  for (let i = 0; i < 4; i++) {
    const mine = i === 0;
    const ry = top + (mine ? 0 : (i - 1 + pay) * rowH);
    const ra = ui * (mine ? pay : 0.9 - i * 0.16);
    if (ra <= 0.004) continue;
    c.save();
    c.globalAlpha *= ra;
    if (mine) {
      c.translate(0, (1 - pay) * -rowH * 0.5);
      glow(c, lx + h * 0.018, ry, h * 0.06, G.jade, 0.5);
      c.fillStyle = G.mint;
      circle(c, lx + h * 0.018, ry, h * 0.011);
      c.fill();
      c.font = `500 ${h * 0.032}px ${SANS}`;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.fillStyle = G.pale;
      c.fillText('Paycheck', lx + h * 0.05, ry);
      c.textAlign = 'right';
      c.fillStyle = G.mint;
      c.fillText(`+${BALANCE.toLocaleString('en-US')}`, rx, ry);
    } else {
      c.strokeStyle = rgba(G.dim, 0.5);
      c.lineWidth = 1.2;
      circle(c, lx + h * 0.018, ry, h * 0.011);
      c.stroke();
      c.fillStyle = rgba(G.dim, 0.42);
      rr(c, lx + h * 0.05, ry - h * 0.007, w * (0.3 - 0.07 * ((i * 7) % 3)), h * 0.014, h * 0.007);
      c.fill();
      c.fillStyle = rgba(G.dim, 0.26);
      rr(c, rx - w * (0.12 + 0.03 * (i % 2)), ry - h * 0.007, w * (0.12 + 0.03 * (i % 2)), h * 0.014, h * 0.007);
      c.fill();
    }
    c.restore();
  }
  // the list runs off the bottom of the screen
  const off = c.createLinearGradient(0, y + h * 0.78, 0, y + h * 0.97);
  off.addColorStop(0, 'rgba(1,10,7,0)');
  off.addColorStop(1, 'rgba(1,10,7,0.95)');
  c.fillStyle = off;
  c.fillRect(x, y + h * 0.78, w, h * 0.22);
  // glass: one soft band of the room's light across it
  const slide = turn * w * 1.6;
  const sheen = c.createLinearGradient(x + slide, y, x + slide + w * 0.9, y + h * 0.55);
  sheen.addColorStop(0, 'rgba(214,255,238,0)');
  sheen.addColorStop(0.08, 'rgba(214,255,238,0.1)');
  sheen.addColorStop(0.42, 'rgba(214,255,238,0.03)');
  sheen.addColorStop(0.43, 'rgba(214,255,238,0)');
  c.fillStyle = sheen;
  c.fillRect(x, y, w, h);
  c.restore();
  // the camera's island
  c.fillStyle = '#010403';
  rr(c, cx - w * 0.13, y + pad + h * 0.02, w * 0.26, h * 0.03, h * 0.015);
  c.fill();
  c.restore();
}

// ---------------------------------------------------------------- gold: cash you can hold

const NOTE = { w: 200, h: 100 };
/** One banknote, face on, painted once. */
const noteFace = () =>
  cached('bank-note', () => {
    const k = 2;
    const [cv, g] = offscreen(NOTE.w * k, NOTE.h * k);
    g.scale(k, k);
    const { w, h } = NOTE;
    const body = g.createLinearGradient(0, 0, w * 0.3, h);
    body.addColorStop(0, '#FFF0BE');
    body.addColorStop(0.35, '#F6CF74');
    body.addColorStop(1, '#C48B2A');
    g.fillStyle = body;
    rr(g, 1, 1, w - 2, h - 2, 9);
    g.fill();
    // engraving: fine level lines, a frame, a medallion with a rose turned inside it
    g.save();
    rr(g, 1, 1, w - 2, h - 2, 9);
    g.clip();
    g.strokeStyle = 'rgba(122,78,14,0.2)';
    g.lineWidth = 0.7;
    g.beginPath();
    for (let y = 5; y < h; y += 3.2) {
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y - 3, w * 0.7, y + 3, w, y);
    }
    g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(122,78,14,0.75)';
    g.lineWidth = 1.6;
    rr(g, 9, 9, w - 18, h - 18, 5);
    g.stroke();
    g.lineWidth = 0.8;
    rr(g, 13, 13, w - 26, h - 26, 3);
    g.stroke();
    const disc = g.createRadialGradient(w / 2 - 6, h / 2 - 8, 2, w / 2, h / 2, 32);
    disc.addColorStop(0, '#FFF6D6');
    disc.addColorStop(1, '#E9B955');
    g.fillStyle = disc;
    circle(g, w / 2, h / 2, 29);
    g.fill();
    g.strokeStyle = 'rgba(122,78,14,0.8)';
    g.lineWidth = 1.5;
    g.stroke();
    g.lineWidth = 0.7;
    g.strokeStyle = 'rgba(122,78,14,0.55)';
    g.beginPath();
    for (let i = 0; i <= 360; i++) {
      const th = (i / 360) * TAU;
      const r = 14 + 10 * Math.cos(th * 7);
      const [x, y] = [w / 2 + Math.cos(th) * r, h / 2 + Math.sin(th) * r];
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
    for (const sx of [-1, 1]) {
      g.beginPath();
      for (let i = 0; i <= 120; i++) {
        const th = (i / 120) * TAU;
        const r = 9 + 3.5 * Math.cos(th * 5);
        const [x, y] = [w / 2 + sx * 62 + Math.cos(th) * r, h / 2 + Math.sin(th) * r];
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }
    // the light it catches along its top edge
    const top = g.createLinearGradient(0, 0, 0, 12);
    top.addColorStop(0, 'rgba(255,255,255,0.7)');
    top.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = top;
    rr(g, 1, 1, w - 2, 12, 9);
    g.fill();
    return cv;
  });

/**
 * A banknote: the only money here that was ever printed. `w` is its width; `flip` turns it about
 * its long axis (0 face on, a quarter turn edge on) and `turn` spins it in the picture.
 */
export function note(c: Ctx, x: number, y: number, w = 60, o: { a?: number; turn?: number; flip?: number; glow?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const face = Math.cos(o.flip ?? 0);
  const h = (w / 2) * Math.max(0.06, Math.abs(face));
  if ((o.glow ?? 0.5) > 0) glow(c, x, y, w * 1.25, G.goldDeep, (o.glow ?? 0.5) * a);
  c.save();
  c.globalAlpha *= clamp(a);
  c.translate(x, y);
  c.rotate(o.turn ?? 0);
  c.drawImage(noteFace(), -w / 2, -h / 2, w, h);
  // edge on, it goes dark; seen from behind, a little darker than from the front
  const dark = (1 - Math.abs(face)) * 0.6 + (face < 0 ? 0.18 : 0);
  if (dark > 0.01) {
    c.fillStyle = `rgba(60,34,4,${dark})`;
    c.fillRect(-w / 2, -h / 2, w, h);
  }
  c.restore();
}

/** A speck: gold dust, or a mote of green light. */
export function speck(c: Ctx, x: number, y: number, r: number, a: number, gold = true) {
  if (a <= 0.01) return;
  glow(c, x, y, r * 7, gold ? G.gold : G.jade, a * 0.55);
  c.save();
  c.globalAlpha *= clamp(a);
  c.fillStyle = gold ? G.goldHi : G.hot;
  circle(c, x, y, r);
  c.fill();
  c.restore();
}

// ---------------------------------------------------------------- a promise

/**
 * A promise: a slip drawn in light, with nothing inside it. `drawn` is how far round its edge
 * has been drawn, 0..1; its dashes never stop moving, because it is never solid.
 */
export function promise(c: Ctx, x: number, y: number, w: number, t: number, o: { a?: number; drawn?: number; text?: string; sub?: string; size?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const h = w * 0.46;
  const drawn = o.drawn ?? 1;
  const peri = 2 * (w + h);
  c.save();
  c.globalAlpha *= clamp(a);
  glow(c, x, y, w * 0.9, G.emerald, 0.34 * drawn);
  // nothing inside: only the faintest breath of light
  c.fillStyle = rgba(G.jade, 0.05 * drawn);
  rr(c, x - w / 2, y - h / 2, w, h, h * 0.16);
  c.fill();
  if (drawn < 1) {
    beam(c, () => rr(c, x - w / 2, y - h / 2, w, h, h * 0.16), { w: 1.5, col: G.jade, hot: G.pale, dash: [peri * drawn, peri], off: 0 });
  } else {
    beam(c, () => rr(c, x - w / 2, y - h / 2, w, h, h * 0.16), { w: 1.5, col: G.jade, hot: G.pale, dash: [w * 0.07, w * 0.045], off: t * 16 });
  }
  c.strokeStyle = rgba(G.jade, 0.3 * drawn);
  c.lineWidth = 1;
  rr(c, x - w / 2 + h * 0.1, y - h / 2 + h * 0.1, w - h * 0.2, h * 0.8, h * 0.09);
  c.stroke();
  const words = clamp((drawn - 0.55) / 0.45);
  said(c, o.text ?? 'a promise', x, y + (o.sub ? -h * 0.1 : h * 0.02), { size: o.size ?? h * 0.36, col: G.pale, a: words, halo: rgba(G.jade, 0.8), haloSize: h * 0.14 });
  if (o.sub) caps(c, o.sub, x, y + h * 0.24, { size: h * 0.12, col: G.dim, a: words });
  c.restore();
}

// ---------------------------------------------------------------- the bank, and you

/** How tall a bank of width w stands. */
export const bankTall = (w: number) => w * 0.68;

/**
 * A bank: steps, columns, a roof, and light inside. `base` is the ground. `name` is cut into the
 * stone over the columns; `warm` is how brightly the hall inside is lit, 0..1.
 */
export function bankHouse(c: Ctx, cx: number, base: number, w: number, o: { a?: number; name?: string; warm?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const warm = o.warm ?? 1;
  const u = w / 420;
  const step = 11 * u;
  const colH = 150 * u;
  const top = base - step * 3 - colH; // where the columns end
  const entH = 34 * u;
  const pedH = 74 * u;
  const half = w * 0.44;
  c.save();
  c.globalAlpha *= clamp(a);
  glow(c, cx, base - colH * 0.6, w * 0.95, G.emerald, 0.22 * warm);
  // the hall inside, seen between the columns: light low down, dark under the roof
  const hall = c.createLinearGradient(0, top, 0, base - step * 3);
  hall.addColorStop(0, '#020A08');
  hall.addColorStop(0.55, '#06281E');
  hall.addColorStop(1, rgba(G.emerald, 0.55 + 0.25 * warm));
  c.fillStyle = hall;
  c.fillRect(cx - half, top, half * 2, colH);
  // the doorway: the brightest thing in it
  const dw = 54 * u;
  const dh = colH * 0.72;
  const doorway = c.createLinearGradient(0, base - step * 3 - dh, 0, base - step * 3);
  doorway.addColorStop(0, rgba(G.jade, 0.5 * warm));
  doorway.addColorStop(1, rgba(G.pale, 0.95 * warm));
  c.fillStyle = doorway;
  c.beginPath();
  c.roundRect(cx - dw / 2, base - step * 3 - dh, dw, dh, [dw / 2, dw / 2, 0, 0]);
  c.fill();
  glow(c, cx, base - step * 3 - dh * 0.4, 130 * u, G.jade, 0.5 * warm);
  // six columns, round in the light
  const cw = 26 * u;
  for (let i = 0; i < 6; i++) {
    const x = cx - half + cw * 0.9 + (i * (half * 2 - cw * 1.8)) / 5;
    const g = c.createLinearGradient(x - cw / 2, 0, x + cw / 2, 0);
    g.addColorStop(0, '#0B211B');
    g.addColorStop(0.22, '#8FE9C8');
    g.addColorStop(0.42, '#2E7560');
    g.addColorStop(0.8, '#0A1F1A');
    g.addColorStop(1, '#030A08');
    c.fillStyle = g;
    c.fillRect(x - cw / 2, top + 8 * u, cw, colH - 14 * u);
    c.fillStyle = 'rgba(0,6,5,0.4)';
    for (const fx of [-0.14, 0.12, 0.32]) c.fillRect(x + fx * cw, top + 8 * u, 1.2 * u, colH - 14 * u);
    // its head and its foot
    c.fillStyle = '#1A4035';
    c.fillRect(x - cw * 0.68, top, cw * 1.36, 8 * u);
    c.fillRect(x - cw * 0.66, base - step * 3 - 7 * u, cw * 1.32, 7 * u);
    c.fillStyle = rgba(G.mint, 0.75);
    c.fillRect(x - cw * 0.68, top, cw * 1.36, 1.2);
  }
  // the steps
  for (let i = 0; i < 3; i++) {
    const sw = half * 2 + (i + 1) * 20 * u;
    const sy = base - step * (3 - i);
    const g = c.createLinearGradient(cx - sw / 2, 0, cx + sw / 2, 0);
    g.addColorStop(0, '#16382E');
    g.addColorStop(0.5, '#0D241D');
    g.addColorStop(1, '#040C0A');
    c.fillStyle = g;
    c.fillRect(cx - sw / 2, sy, sw, step);
    c.fillStyle = rgba(G.mint, 0.6 - i * 0.12);
    c.fillRect(cx - sw / 2, sy, sw, 1.2);
  }
  // the stone over the columns, with the name cut into it
  const ent = c.createLinearGradient(cx - half, 0, cx + half, 0);
  ent.addColorStop(0, '#1C4A3C');
  ent.addColorStop(0.45, '#0F2B23');
  ent.addColorStop(1, '#040D0A');
  c.fillStyle = ent;
  c.fillRect(cx - half - 10 * u, top - entH, half * 2 + 20 * u, entH);
  c.fillStyle = rgba(G.mint, 0.8);
  c.fillRect(cx - half - 10 * u, top - entH, half * 2 + 20 * u, 1.3);
  c.fillStyle = 'rgba(0,5,4,0.6)';
  c.fillRect(cx - half - 10 * u, top - 3 * u, half * 2 + 20 * u, 3 * u);
  if (o.name) caps(c, o.name, cx, top - entH / 2, { size: 13.5 * u, col: G.mint, a: 0.9, halo: rgba(G.jade, 0.7) });
  // the roof
  const roof = () => {
    c.beginPath();
    c.moveTo(cx - half - 22 * u, top - entH);
    c.lineTo(cx, top - entH - pedH);
    c.lineTo(cx + half + 22 * u, top - entH);
    c.closePath();
  };
  const ped = c.createLinearGradient(cx - half, top - entH - pedH, cx + half, top - entH);
  ped.addColorStop(0, '#22594A');
  ped.addColorStop(0.5, '#0E2921');
  ped.addColorStop(1, '#040C0A');
  c.fillStyle = ped;
  roof();
  c.fill();
  c.fillStyle = 'rgba(0,6,5,0.55)';
  c.beginPath();
  c.moveTo(cx - half + 26 * u, top - entH - 7 * u);
  c.lineTo(cx, top - entH - pedH + 17 * u);
  c.lineTo(cx + half - 26 * u, top - entH - 7 * u);
  c.closePath();
  c.fill();
  c.strokeStyle = rgba(G.jade, 0.5);
  c.lineWidth = 1.2;
  circle(c, cx, top - entH - pedH * 0.36, 11 * u);
  c.stroke();
  const edge = c.createLinearGradient(cx - half, 0, cx + half, 0);
  edge.addColorStop(0, rgba(G.pale, 0.95));
  edge.addColorStop(0.5, rgba(G.mint, 0.8));
  edge.addColorStop(1, rgba(G.jade, 0.2));
  c.strokeStyle = edge;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(cx - half - 22 * u, top - entH);
  c.lineTo(cx, top - entH - pedH);
  c.lineTo(cx + half + 22 * u, top - entH);
  c.stroke();
  c.restore();
}

/** A person, kept very simple: a head, and a body that stands. `base` is where they stand, `s` how tall; `side` is where their light comes from (-1 the left). */
export function figure(c: Ctx, x: number, base: number, s = 250, o: { a?: number; side?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const side = o.side ?? -1;
  const r = s * 0.135;
  const bw = s * 0.23;
  const sh = base - s * 0.68;
  const body = () => {
    c.beginPath();
    c.arc(x, base - s + r, r, 0, TAU);
    c.moveTo(x - bw, base);
    c.lineTo(x - bw, sh + bw);
    c.arc(x, sh + bw, bw, Math.PI, 0);
    c.lineTo(x + bw, base);
    c.closePath();
  };
  c.save();
  c.globalAlpha *= clamp(a);
  glow(c, x + side * bw, base - s * 0.55, s * 0.6, G.emerald, 0.18);
  const g = c.createLinearGradient(x + side * bw, 0, x - side * bw, 0);
  g.addColorStop(0, '#2A6A57');
  g.addColorStop(0.3, '#10302A');
  g.addColorStop(1, '#040B09');
  c.fillStyle = g;
  body();
  c.fill();
  const rim = c.createLinearGradient(x + side * bw, 0, x - side * bw * 0.6, 0);
  rim.addColorStop(0, rgba(G.pale, 0.95));
  rim.addColorStop(0.45, rgba(G.jade, 0.35));
  rim.addColorStop(1, rgba(G.jade, 0.05));
  c.strokeStyle = rim;
  c.lineWidth = Math.max(1.4, s * 0.008);
  body();
  c.stroke();
  c.restore();
}
