/**
 * bank: the film's light. Everything a produced shot is drawn with (BIBLE, "The look": dark
 * and atmospheric, everything drawn in light, clean glowing shapes with almost no detail).
 *
 * One rule runs through the whole film, and the picture teaches it before the words do:
 *   solid light    is cash, money you can hold;
 *   hollow light   (a fine line, a thread, a number in outline) is a promise.
 *
 * A shot is painted from nothing as a function of one clock that never stops: its motion runs
 * on while the viewer waits on the arrow (BIBLE, "A shot never ends on a frozen frame").
 * Nothing here blurs or shadows per frame: the glow is a few wide strokes and cached sprites,
 * and one bloom of the finished picture, so every shot holds its 60 frames a second.
 */
import './look.css';
import { bloom } from '../../src/engine/atmosphere';
import type { Frame } from '../../src/engine/canvas';
import { cached, clamp, ease, legible, lerp, offscreen, prng, rgba, seg, TAU, type Ctx } from '../../src/engine/draw';
import { glow, haze, SANS, shade } from '../../src/engine/house';
import type { Scene, SceneContext } from '../../src/engine/types';
import { splitSentences } from '../../src/engine/util';
import manifest from './voice/manifest.json';

export { cached, clamp, ease, glow, haze, lerp, offscreen, prng, seg, shade, TAU, type Ctx, type Frame };

/** A label's size, in stage units, that can still be read on this screen (a phone shows the stage small). */
export const fit = (f: Frame, px: number, min = 9) => legible(px, f, min);

/** The palette: green (00-question.md). A dark night, and one light in four strengths. */
export const G = {
  night0: '#010504',
  night1: '#03110B',
  /** The air, where the light reaches it. */
  deep: '#0C6042',
  /** The skirt of every light. */
  emerald: '#14CC8A',
  /** The body of a line. */
  mint: '#6CF7BD',
  /** Labels, and anything quiet. */
  pale: '#C6FFE8',
  /** White-hot: what the eye should be on. */
  hot: '#F5FFFB',
};

/** The made-up example balance, the same all through (checks/onscreen-facts.md). */
export const BALANCE = 2000;
export const money = (n: number) => Math.round(n).toLocaleString('en-US');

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

/**
 * Paints the whole frame at time t. t follows the shot's timeline to the end of its motion,
 * then runs on in real time for as long as the viewer waits. `f.film` is the film's own clock,
 * unbroken across shots: use it for what only breathes or drifts.
 */
export type Draw = (c: Ctx, t: number, P: Pace, f: Frame) => void;

export const shot = (draw: Draw): Scene => shotWith(() => draw);
/** The same, for a shot that sets something up first (a touch moment). */
export function shotWith(make: (ctx: SceneContext) => Draw): Scene {
  return (ctx) => {
    ctx.look('house');
    const P = pace(ctx);
    const draw = make(ctx);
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
    ctx.ownLoop();
    ctx.paint(
      (c, f) => {
        night(c, f);
        warm(c);
        c.save();
        c.lineCap = 'round';
        c.lineJoin = 'round';
        draw(c, clock(f), P, f);
        c.restore();
        bloom(c, 0.36);
      },
      { seconds, ambient: true },
    );
  };
}

// ---------------------------------------------------------------- motion

/** 0 → 1 from a, over d seconds, eased. */
export const rise = (t: number, a: number, d = 0.7) => seg(t, a, a + d, ease.io);
/** The same, arriving softly (for things that land). */
export const land = (t: number, a: number, d = 0.7) => seg(t, a, a + d, ease.out);
/** Soft in, soft out, across u 0..1. */
export const env = (u: number, edge = 0.14) => clamp(u / edge) * clamp((1 - u) / edge);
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
/** A point on a curve through one control point. */
export type Pt = [number, number];
export const along = (a: Pt, q: Pt, b: Pt, u: number): Pt => {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * q[0] + u * u * b[0], v * v * a[1] + 2 * v * u * q[1] + u * u * b[1]];
};
/** The way such a curve is heading at u. */
export const heading = (a: Pt, q: Pt, b: Pt, u: number) => Math.atan2(lerp(q[1] - a[1], b[1] - q[1], u), lerp(q[0] - a[0], b[0] - q[0], u));

// ---------------------------------------------------------------- the night

const DUST = (() => {
  const r = prng(41);
  return Array.from({ length: 26 }, () => ({ x: r() * 1700, y: 30 + r() * 600, v: 3 + r() * 7, ph: r() * TAU, s: 0.7 + r() * 0.9, a: 0.05 + r() * 0.12 }));
})();

/** The dark every shot sits in: a deep green night with one soft pool of air, and a little dust adrift. */
export function night(c: Ctx, f: Frame) {
  const w = Math.max(320, Math.round(c.canvas.width / 2));
  const back = cached(`bank-night-${w}`, () => {
    const [cv, g] = offscreen(w, (w * 9) / 16);
    g.scale(w / 1600, w / 1600);
    const sky = g.createLinearGradient(0, 0, 0, 900);
    sky.addColorStop(0, G.night0);
    sky.addColorStop(1, G.night1);
    g.fillStyle = sky;
    g.fillRect(0, 0, 1600, 900);
    const pool = g.createRadialGradient(800, 330, 0, 800, 330, 860);
    for (let i = 0; i <= 10; i++) pool.addColorStop(i / 10, rgba(G.deep, 0.34 * (1 - (i / 10) ** 2) ** 2));
    g.fillStyle = pool;
    g.fillRect(0, 0, 1600, 900);
    const edge = g.createRadialGradient(800, 380, 420, 800, 380, 1080);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = edge;
    g.fillRect(0, 0, 1600, 900);
    // (a breath of noise, so the dark gradients do not band)
    const r = prng(9);
    const px = g.getImageData(0, 0, cv.width, cv.height);
    for (let i = 0; i < px.data.length; i += 4) {
      const n = (r() - 0.5) * 3;
      px.data[i] += n;
      px.data[i + 1] += n;
      px.data[i + 2] += n;
    }
    g.putImageData(px, 0, 0);
    return cv;
  });
  c.drawImage(back, 0, 0, 1600, 900);
  c.save();
  c.fillStyle = G.pale;
  for (const d of DUST) {
    const x = ((d.x + f.film * d.v) % 1700) - 50;
    const y = d.y + Math.sin(f.film * 0.17 + d.ph) * 16;
    c.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(f.film * 0.5 + d.ph * 3));
    c.beginPath();
    c.arc(x, y, d.s, 0, TAU);
    c.fill();
  }
  c.restore();
}

// ---------------------------------------------------------------- drawing in light

/** Draw at an opacity; nothing at all when it is invisible. */
export function fade(c: Ctx, a: number, draw: () => void) {
  if (a <= 0.004) return;
  c.save();
  c.globalAlpha *= clamp(a);
  draw();
  c.restore();
}
/** Draw moved, turned and scaled about a point. */
export function about(c: Ctx, x: number, y: number, o: { dx?: number; dy?: number; turn?: number; s?: number; sx?: number }, draw: () => void) {
  c.save();
  c.translate(x + (o.dx ?? 0), y + (o.dy ?? 0));
  c.rotate(o.turn ?? 0);
  const s = Math.max(o.s ?? 1, 0.0001);
  c.scale(s * Math.max(o.sx ?? 1, 0.0001), s);
  c.translate(-x, -y);
  draw();
  c.restore();
}

export interface Ink {
  a?: number;
  /** The width of the line's bright heart. */
  w?: number;
  dash?: number[];
  /** How far the dashes have marched. */
  off?: number;
  /** White-hot, or the quiet body colour. Default: the body. */
  hot?: boolean;
  /** How much of a skirt of light it throws, 0..1. */
  skirt?: number;
}

/** A line of light along `path`: a bright heart, a body, and a wide soft skirt. */
export function lit(c: Ctx, path: (c: Ctx) => void, o: Ink = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.004) return;
  const w = o.w ?? 2;
  const skirt = o.skirt ?? 1;
  const base = c.globalAlpha;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.setLineDash(o.dash ?? []);
  c.lineDashOffset = -(o.off ?? 0);
  c.beginPath();
  path(c);
  c.strokeStyle = G.emerald;
  if (skirt > 0) {
    c.globalAlpha = base * a * 0.08 * skirt;
    c.lineWidth = w + 13;
    c.stroke();
    c.globalAlpha = base * a * 0.24 * skirt;
    c.lineWidth = w + 4.5;
    c.stroke();
  }
  c.globalAlpha = base * a;
  c.strokeStyle = o.hot ? G.hot : G.mint;
  c.lineWidth = w;
  c.stroke();
  c.restore();
}

/** A shape of solid light. */
export function solid(c: Ctx, path: (c: Ctx) => void, a = 1, rule: CanvasFillRule = 'nonzero') {
  if (a <= 0.004) return;
  const base = c.globalAlpha;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.beginPath();
  path(c);
  c.strokeStyle = G.emerald;
  c.globalAlpha = base * a * 0.1;
  c.lineWidth = 14;
  c.stroke();
  c.globalAlpha = base * a * 0.3;
  c.lineWidth = 5;
  c.stroke();
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = base * a;
  c.fillStyle = G.hot;
  c.fill(rule);
  c.restore();
}

/** A point of light. */
export function mote(c: Ctx, x: number, y: number, r: number, a = 1) {
  if (a <= 0.004 || r <= 0.05) return;
  glow(c, x, y, r * 7, G.emerald, 0.5 * a);
  glow(c, x, y, r * 2.6, G.hot, a);
}

export interface Type {
  a?: number;
  align?: CanvasTextAlign;
  weight?: number;
  col?: string;
  /** Letter spacing, in ems. */
  track?: number;
  /** A skirt of light around the letters, 0..1. */
  halo?: number;
}
const font = (c: Ctx, size: number, o: Type) => {
  c.font = `${o.weight ?? 500} ${size}px ${SANS}`;
  c.letterSpacing = `${(o.track ?? 0) * size}px`;
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
};
/** Words in the picture: the clean sans, in light. */
export function write(c: Ctx, str: string, x: number, y: number, size = 24, o: Type = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.004) return;
  const base = c.globalAlpha;
  c.save();
  font(c, size, o);
  if (o.halo) {
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = G.emerald;
    c.lineJoin = 'round';
    c.globalAlpha = base * a * 0.07 * o.halo;
    c.lineWidth = size * 0.3;
    c.strokeText(str, x, y);
    c.globalAlpha = base * a * 0.2 * o.halo;
    c.lineWidth = size * 0.1;
    c.strokeText(str, x, y);
    c.globalCompositeOperation = 'source-over';
  }
  c.globalAlpha = base * a;
  c.fillStyle = o.col ?? G.pale;
  c.fillText(str, x, y);
  c.restore();
}
/** A quiet label: what a thing is, in the script's own words. */
export const label = (c: Ctx, str: string, x: number, y: number, size = 22, o: Type = {}) => write(c, str, x, y, size, { col: G.pale, track: 0.02, ...o, a: 0.78 * (o.a ?? 1) });

/**
 * An amount of money, as the film writes it. `solid` 1: filled with light, as money looks when
 * you believe it is a thing. `solid` 0: a fine outline and nothing in it, which is what it is.
 * Every digit takes the same room, so a number that is counting does not shiver.
 */
export function figure(c: Ctx, str: string, x: number, y: number, size: number, o: { a?: number; solid?: number; glow?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.004) return;
  const full = clamp(o.solid ?? 1);
  const base = c.globalAlpha;
  const ref = size <= 70 ? 64 : 128;
  const k = size / ref;
  const marks = [...str].map((ch) => mark(ch, ref));
  const step = mark('0', ref).w;
  const widths = [...str].map((ch, i) => (/\d/.test(ch) ? step : marks[i].w) * k);
  const total = widths.reduce((n, w) => n + w, 0);
  const each = (layer: 'halo' | 'line' | 'fill') => {
    let at = x - total / 2;
    marks.forEach((m, i) => {
      c.drawImage(m[layer], at + widths[i] / 2 - (m.W * k) / 2, y - (m.H * k) / 2, m.W * k, m.H * k);
      at += widths[i];
    });
  };
  if ((o.glow ?? 1) > 0) haze(c, x, y, total * 0.9, size * 1.5, G.emerald, 0.1 * a * (o.glow ?? 1) * (0.5 + 0.5 * full));
  c.save();
  c.imageSmoothingQuality = 'high';
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = base * a;
  each('halo');
  // the outline: all that is left of it when it is hollow
  c.globalAlpha = base * a * (1 - full * 0.4);
  each('line');
  if (full > 0.004) {
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = base * a * full;
    each('fill');
  }
  c.restore();
}

interface Mark {
  halo: HTMLCanvasElement;
  line: HTMLCanvasElement;
  fill: HTMLCanvasElement;
  /** The character's own width, and its sprite's width and height, at the size it was painted. */
  w: number;
  W: number;
  H: number;
}
const marks = new Map<string, Mark>();
/** Every character a number in this film is written with. */
const WANTED = [...'0123456789,'].flatMap((ch) => [64, 128].map((ref) => [ch, ref] as const));
let warmed = 0;
let warmedFace = -1;
/**
 * Paints the numbers' characters ahead of need, one a frame, so no frame has to paint several at
 * once. Each is also drawn once, invisibly small and faint, so the graphics card already holds it
 * when it is first shown (the first draw of a sprite is the slow one).
 */
function warm(c: Ctx) {
  const face = document.fonts.check(`600 64px ${SANS}`) ? 1 : 0;
  if (face !== warmedFace) (warmedFace = face), (warmed = 0);
  if (warmed >= WANTED.length) return;
  const m = mark(...WANTED[warmed++]);
  c.save();
  c.globalAlpha = 0.01;
  for (const layer of [m.halo, m.line, m.fill]) c.drawImage(layer, 0, 0, 1, 1);
  c.restore();
}
/**
 * One character of a number, painted once in its three layers (halo, outline, solid) and scaled
 * to size after: stroking large type afresh every frame costs several times the paint budget.
 */
function mark(ch: string, ref: number): Mark {
  const face = `600 ${ref}px ${SANS}`;
  // (painted again once the real typeface has arrived)
  const key = `${ch}|${ref}|${typeof document !== 'undefined' && document.fonts.check(face) ? 1 : 0}`;
  let m = marks.get(key);
  if (m) return m;
  const sharp = ref <= 64 ? 2 : 1.5;
  const [, probe] = offscreen(1, 1);
  probe.font = face;
  const w = probe.measureText(ch).width;
  const W = w + ref * 0.4;
  const H = ref * 1.6;
  const layer = (paint: (g: Ctx) => void) => {
    const [cv, g] = offscreen(W * sharp, H * sharp);
    g.scale(sharp, sharp);
    g.font = face;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    paint(g);
    return cv;
  };
  m = {
    w,
    W,
    H,
    halo: layer((g) => {
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = G.emerald;
      g.globalAlpha = 0.05;
      g.lineWidth = ref * 0.17;
      g.strokeText(ch, W / 2, H / 2);
      g.globalAlpha = 0.15;
      g.lineWidth = ref * 0.06;
      g.strokeText(ch, W / 2, H / 2);
    }),
    line: layer((g) => {
      g.strokeStyle = G.mint;
      g.lineWidth = Math.max(1.3, ref * 0.02);
      g.strokeText(ch, W / 2, H / 2);
    }),
    fill: layer((g) => {
      g.fillStyle = G.hot;
      g.fillText(ch, W / 2, H / 2);
    }),
  };
  marks.set(key, m);
  return m;
}

/** A question, hanging in the dark. */
export function ask(c: Ctx, x: number, y: number, size: number, t: number, a = 1) {
  if (a <= 0.004) return;
  const dy = Math.sin(t * 1.3) * size * 0.05;
  haze(c, x, y + dy, size * 0.9, size * 0.9, G.emerald, 0.14 * a);
  write(c, '?', x, y + dy, size, { a, weight: 500, col: G.hot, halo: 1 });
}

// ---------------------------------------------------------------- the things of this film

/**
 * A banknote: a bar of light with a body to it (a bright edge, a soft fill) and a ring in its
 * middle. The only money here you can hold.
 */
export function note(c: Ctx, x: number, y: number, w = 60, o: { a?: number; turn?: number; s?: number; back?: boolean; ring?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.004) return;
  const h = w * 0.44;
  const base = c.globalAlpha;
  about(c, x, y, { turn: o.turn, s: o.s }, () => {
    c.save();
    c.beginPath();
    c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.16);
    if (o.back) {
      // (in a stack, a note hides the one under it)
      c.globalAlpha = base * a;
      c.fillStyle = G.night1;
      c.fill();
    }
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = base * a * 0.36;
    c.fillStyle = G.mint;
    c.fill();
    c.restore();
    lit(c, (c) => c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.16), { a, w: Math.max(1.3, w * 0.024), hot: true, skirt: 0.8 });
    // (in a stack only the top note shows its face)
    const ring = a * clamp(o.ring ?? 1);
    if (ring > 0.004) lit(c, (c) => c.arc(x, y, h * 0.2, 0, TAU), { a: ring, w: Math.max(1.3, w * 0.024), hot: true, skirt: 0.8 });
  });
}

/** The viewer's phone: one rounded line. `drawn` 0..1 is how much of it has been drawn. */
export function phone(c: Ctx, cx: number, cy: number, h: number, o: { a?: number; drawn?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const w = h * 0.52;
  const r = h * 0.085;
  const around = 2 * (w + h) - 8 * r + TAU * r;
  const drawn = clamp(o.drawn ?? 1);
  lit(c, (c) => c.roundRect(cx - w / 2, cy - h / 2, w, h, r), { a, w: 2.2, dash: drawn < 1 ? [around * drawn, around] : undefined });
  lit(c, (c) => (c.moveTo(cx - w * 0.13, cy + h * 0.445), c.lineTo(cx + w * 0.13, cy + h * 0.445)), { a: a * 0.55 * seg(drawn, 0.8, 1), w: 2, skirt: 0.5 });
}

/** A bank: a ring of light with a soft glow inside. `drawn` 0..1 is how much of it has been drawn. */
export function hub(c: Ctx, x: number, y: number, r: number, o: { a?: number; drawn?: number; warm?: number; w?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.004) return;
  const drawn = clamp(o.drawn ?? 1);
  haze(c, x, y, r * 1.5, r * 1.5, G.emerald, (0.09 + 0.14 * (o.warm ?? 0)) * a * drawn);
  lit(c, (c) => c.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * drawn), { a, w: o.w ?? 2.4 });
}

/** How long a curve through one control point is, near enough. */
export function reach(a: Pt, q: Pt, b: Pt) {
  let n = 0;
  let p = a;
  for (let i = 1; i <= 16; i++) {
    const s = along(a, q, b, i / 16);
    n += Math.hypot(s[0] - p[0], s[1] - p[1]);
    p = s;
  }
  return n;
}
/** A thread of light from a to b, bowed through q. `drawn` 0..1 grows it from a. */
export function thread(c: Ctx, a: Pt, q: Pt, b: Pt, o: Ink & { drawn?: number } = {}) {
  const drawn = clamp(o.drawn ?? 1);
  if (drawn <= 0.002) return;
  const end = along(a, q, b, drawn);
  // (the part of the curve from a to u is itself a curve through one point)
  const mid: Pt = [lerp(a[0], q[0], drawn), lerp(a[1], q[1], drawn)];
  lit(c, (c) => (c.moveTo(a[0], a[1]), c.quadraticCurveTo(mid[0], mid[1], end[0], end[1])), o);
}
